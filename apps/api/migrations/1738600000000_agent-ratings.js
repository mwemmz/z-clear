/* eslint-disable */
// Agent ratings for the published directory. Rows are tenant-owned (the agency's
// tenant) and covered by RLS. `is_sample` marks synthetic demo ratings so the UI
// can label them honestly; real ratings will arrive only through a consented
// post-case flow that does not exist yet. The directory function stays the only
// cross-tenant read and now also returns an average, a count and the latest
// three ratings. No contact details, TPIN or case data are exposed.

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE agent_ratings (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      agent_profile_id uuid NOT NULL REFERENCES agent_profiles(id) ON DELETE CASCADE,
      rating smallint NOT NULL CONSTRAINT agent_ratings_rating_check CHECK (rating BETWEEN 1 AND 5),
      comment text NOT NULL CONSTRAINT agent_ratings_comment_len CHECK (char_length(comment) <= 500),
      reviewer_label text NOT NULL,
      is_sample boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX agent_ratings_profile_idx ON agent_ratings (agent_profile_id, created_at DESC);

    ALTER TABLE agent_ratings ENABLE ROW LEVEL SECURITY;
    CREATE POLICY agent_ratings_isolation ON agent_ratings
      USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
      WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

    DROP FUNCTION published_agent_directory();
    CREATE FUNCTION published_agent_directory()
      RETURNS TABLE(
        id uuid, tenant_id uuid, user_id uuid, agency_name text,
        location text, service_area text, languages text, licence_status text,
        rating_average numeric, rating_count integer, recent_ratings jsonb
      )
      LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
        SELECT ap.id, ap.tenant_id, ap.user_id, ap.agency_name, ap.location,
               ap.service_area, ap.languages, ap.licence_status,
               (SELECT round(avg(r.rating)::numeric, 1) FROM agent_ratings r
                 WHERE r.agent_profile_id = ap.id),
               (SELECT count(*)::integer FROM agent_ratings r
                 WHERE r.agent_profile_id = ap.id),
               coalesce((
                 SELECT jsonb_agg(jsonb_build_object(
                          'rating', x.rating, 'comment', x.comment,
                          'reviewer', x.reviewer_label, 'isSample', x.is_sample,
                          'createdAt', x.created_at) ORDER BY x.created_at DESC)
                 FROM (SELECT * FROM agent_ratings r
                        WHERE r.agent_profile_id = ap.id
                        ORDER BY r.created_at DESC LIMIT 3) x
               ), '[]'::jsonb)
        FROM agent_profiles ap
        JOIN tenants t ON t.id = ap.tenant_id
        WHERE ap.is_published = true AND t.is_active = true
        ORDER BY ap.agency_name, ap.id;
      $$;
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP FUNCTION IF EXISTS published_agent_directory();
    CREATE FUNCTION published_agent_directory()
      RETURNS TABLE(
        id uuid, tenant_id uuid, user_id uuid, agency_name text,
        location text, service_area text, languages text, licence_status text
      )
      LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
        SELECT ap.id, ap.tenant_id, ap.user_id, ap.agency_name, ap.location,
               ap.service_area, ap.languages, ap.licence_status
        FROM agent_profiles ap
        JOIN tenants t ON t.id = ap.tenant_id
        WHERE ap.is_published = true AND t.is_active = true
        ORDER BY ap.agency_name, ap.id;
      $$;
    DROP POLICY IF EXISTS agent_ratings_isolation ON agent_ratings;
    DROP TABLE IF EXISTS agent_ratings;
  `);
};
