SET search_path TO swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS product_requests (
 id TEXT PRIMARY KEY, buyer_id TEXT NOT NULL REFERENCES accounts(id), category TEXT NOT NULL, title TEXT NOT NULL, details TEXT NOT NULL,
 quantity BIGINT NOT NULL CHECK(quantity>0), pin TEXT NOT NULL, shop_id TEXT REFERENCES shops(id), product_id TEXT REFERENCES products(id),
 response TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','assigned','offered','closed','cancelled')),
 version BIGINT NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS product_requests_buyer_idx ON product_requests(buyer_id,created_at);
CREATE INDEX IF NOT EXISTS product_requests_shop_idx ON product_requests(shop_id,status,created_at);
CREATE INDEX IF NOT EXISTS product_requests_status_idx ON product_requests(status,created_at);
ALTER TABLE product_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON product_requests FROM PUBLIC,anon,authenticated;
RESET search_path;
