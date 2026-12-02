SET search_path TO swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS category_requests (
 id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id), requested_name TEXT NOT NULL, product_name TEXT NOT NULL,
 details TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','mapped','planned','rejected')),
 mapped_category TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', version BIGINT NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS category_requests_shop_idx ON category_requests(shop_id,created_at);
CREATE INDEX IF NOT EXISTS category_requests_status_idx ON category_requests(status,created_at);
ALTER TABLE category_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON category_requests FROM PUBLIC,anon,authenticated;
RESET search_path;
