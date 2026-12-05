/* eslint-disable */
// Case messages: one shared thread per case so the importer, the appointed
// agency and operations see the same record. Rows are tenant-owned (the agency
// tenant the importer joins on appointment) and covered by the existing tenant
// RLS pattern. There is no edit or delete path in the application: a message is
// a record, not a draft. No attachments, no push or SMS delivery.

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE case_messages (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
      author_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
      author_role text NOT NULL
        CONSTRAINT case_messages_role_check
        CHECK (author_role IN ('agency_owner','agent_staff','client_viewer','platform_admin')),
      body text NOT NULL
        CONSTRAINT case_messages_body_len CHECK (char_length(btrim(body)) BETWEEN 1 AND 1000),
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX case_messages_thread_idx ON case_messages (tenant_id, shipment_id, created_at);

    ALTER TABLE case_messages ENABLE ROW LEVEL SECURITY;
    CREATE POLICY case_messages_isolation ON case_messages
      USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
      WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`DROP TABLE IF EXISTS case_messages;`);
};
