-- Additive migration; apply after order-operations.sql.
BEGIN;
ALTER TABLE swiftbasket.products ADD COLUMN IF NOT EXISTS gallery text NOT NULL DEFAULT '[]';
ALTER TABLE swiftbasket.products ADD COLUMN IF NOT EXISTS hsn text NOT NULL DEFAULT '';
ALTER TABLE swiftbasket.fulfilments ADD COLUMN IF NOT EXISTS customer_received_at text;
COMMIT;
