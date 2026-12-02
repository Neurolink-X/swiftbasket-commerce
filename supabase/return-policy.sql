SET search_path TO swiftbasket,pg_catalog;
ALTER TABLE products ADD COLUMN IF NOT EXISTS return_policy TEXT NOT NULL DEFAULT 'return_7' CHECK(return_policy IN ('return_7','exchange_7','issue_only'));
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS return_policy TEXT NOT NULL DEFAULT 'return_7' CHECK(return_policy IN ('return_7','exchange_7','issue_only'));
ALTER TABLE return_requests DROP CONSTRAINT IF EXISTS return_requests_kind_check;
ALTER TABLE return_requests ADD CONSTRAINT return_requests_kind_check CHECK(kind IN ('return','exchange','damaged','missing','wrong','defective','not_as_described','late'));
RESET search_path;
