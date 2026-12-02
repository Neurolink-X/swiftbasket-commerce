-- Additive private procurement and account rate limiting.
BEGIN;
SET LOCAL search_path=swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS api_rate_limits(actor_id text NOT NULL,bucket text NOT NULL,window_start bigint NOT NULL,hits bigint NOT NULL CHECK(hits>0),PRIMARY KEY(actor_id,bucket));
CREATE TABLE IF NOT EXISTS suppliers(id text PRIMARY KEY,shop_id text NOT NULL REFERENCES shops(id),name text NOT NULL,contact text NOT NULL DEFAULT '',active integer NOT NULL DEFAULT 1 CHECK(active IN (0,1)),created_at text NOT NULL,UNIQUE(id,shop_id));
CREATE TABLE IF NOT EXISTS purchase_orders(id text PRIMARY KEY,shop_id text NOT NULL REFERENCES shops(id),supplier_id text NOT NULL,product_id text NOT NULL REFERENCES products(id),quantity bigint NOT NULL CHECK(quantity BETWEEN 1 AND 100000),unit_cost bigint NOT NULL CHECK(unit_cost BETWEEN 0 AND 100000000),status text NOT NULL CHECK(status IN ('draft','ordered','received','cancelled')),version bigint NOT NULL DEFAULT 1,created_at text NOT NULL,updated_at text NOT NULL,received_at text,FOREIGN KEY(supplier_id,shop_id) REFERENCES suppliers(id,shop_id));
CREATE INDEX IF NOT EXISTS suppliers_shop_idx ON suppliers(shop_id);
CREATE INDEX IF NOT EXISTS purchase_orders_shop_idx ON purchase_orders(shop_id,created_at);
CREATE INDEX IF NOT EXISTS purchase_orders_supplier_idx ON purchase_orders(supplier_id,shop_id);
CREATE INDEX IF NOT EXISTS purchase_orders_product_idx ON purchase_orders(product_id);

ALTER TABLE api_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON api_rate_limits,suppliers,purchase_orders FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION swiftbasket.purchase_receipt_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
BEGIN
 IF NEW.status=OLD.status THEN RETURN NEW; END IF;
 IF NOT ((OLD.status='draft' AND NEW.status IN ('ordered','cancelled')) OR (OLD.status='ordered' AND NEW.status IN ('received','cancelled'))) THEN RAISE EXCEPTION 'invalid_purchase_transition' USING ERRCODE='23514'; END IF;
 IF NEW.status='received' THEN
  UPDATE products SET stock=stock+OLD.quantity,version=version+1 WHERE id=OLD.product_id AND shop_id=OLD.shop_id AND sample=0 AND stock<=100000-OLD.quantity;
  IF NOT FOUND THEN RAISE EXCEPTION 'purchase_stock_limit_or_product_unavailable' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS purchase_receipt_guard ON purchase_orders;
CREATE TRIGGER purchase_receipt_guard BEFORE UPDATE OF status ON purchase_orders FOR EACH ROW EXECUTE FUNCTION swiftbasket.purchase_receipt_guard();
REVOKE ALL ON FUNCTION swiftbasket.purchase_receipt_guard() FROM PUBLIC,anon,authenticated;
COMMIT;
