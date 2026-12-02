ALTER TABLE products ADD COLUMN return_policy TEXT NOT NULL DEFAULT 'return_7' CHECK(return_policy IN ('return_7','exchange_7','issue_only'));
ALTER TABLE order_items ADD COLUMN return_policy TEXT NOT NULL DEFAULT 'return_7' CHECK(return_policy IN ('return_7','exchange_7','issue_only'));
