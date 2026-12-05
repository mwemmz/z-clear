/* eslint-disable */
// Real post-case ratings. A rating is tied to one delivered case and the
// importer who rated it (one rating per case). Sample rows keep both columns
// NULL and stay flagged is_sample. Writes happen inside the agency tenant, which
// the importer joins when appointing, so the existing tenant RLS policy applies.

exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE agent_ratings
      ADD COLUMN shipment_id uuid REFERENCES shipments(id) ON DELETE SET NULL,
      ADD COLUMN rater_user_id uuid REFERENCES users(id) ON DELETE SET NULL;
    CREATE UNIQUE INDEX agent_ratings_shipment_uidx
      ON agent_ratings (shipment_id) WHERE shipment_id IS NOT NULL;
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP INDEX IF EXISTS agent_ratings_shipment_uidx;
    ALTER TABLE agent_ratings DROP COLUMN IF EXISTS rater_user_id, DROP COLUMN IF EXISTS shipment_id;
  `);
};
