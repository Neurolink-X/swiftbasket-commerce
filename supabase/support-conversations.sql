SET search_path TO swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS ticket_messages (
 id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL REFERENCES tickets(id), actor_id TEXT NOT NULL REFERENCES accounts(id),
 author_role TEXT NOT NULL CHECK(author_role IN ('customer','admin')), body TEXT NOT NULL,
 resulting_status TEXT NOT NULL CHECK(resulting_status IN ('open','resolved')), created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ticket_messages_thread_idx ON ticket_messages(ticket_id,created_at,id);
CREATE INDEX IF NOT EXISTS tickets_status_created_idx ON tickets(status,created_at);
ALTER TABLE ticket_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ticket_messages FROM PUBLIC,anon,authenticated;
RESET search_path;
