SET search_path TO swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS listing_reports(
 id TEXT PRIMARY KEY, reporter_id TEXT NOT NULL REFERENCES accounts(id), product_id TEXT NOT NULL REFERENCES products(id), product_name TEXT NOT NULL,
 reason TEXT NOT NULL CHECK(reason IN ('misleading','counterfeit','unsafe','incorrect_details','other')), details TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','dismissed','action_taken')), note TEXT NOT NULL DEFAULT '', version BIGINT NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS listing_reports_one_open_idx ON listing_reports(reporter_id,product_id) WHERE status='pending';
CREATE INDEX IF NOT EXISTS listing_reports_reporter_idx ON listing_reports(reporter_id,created_at,id);
CREATE INDEX IF NOT EXISTS listing_reports_queue_idx ON listing_reports(status,created_at,id);
ALTER TABLE listing_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON listing_reports FROM PUBLIC,anon,authenticated;
RESET search_path;
