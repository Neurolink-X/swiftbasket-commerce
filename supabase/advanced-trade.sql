-- Additive release migration. Apply after product-specifications.sql.
BEGIN;
SET LOCAL search_path=swiftbasket,pg_catalog;
ALTER TABLE products ADD COLUMN IF NOT EXISTS bulk_min2 bigint NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS bulk_price2 bigint NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS bulk_min3 bigint NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS bulk_price3 bigint NOT NULL DEFAULT 0;
ALTER TABLE products DROP CONSTRAINT IF EXISTS product_extra_slabs;
ALTER TABLE products ADD CONSTRAINT product_extra_slabs CHECK (
 ((bulk_min2=0 AND bulk_price2=0) OR (bulk_min>0 AND bulk_min2>bulk_min AND bulk_min2<=1000 AND bulk_price2>=100 AND bulk_price2<bulk_price))
 AND ((bulk_min3=0 AND bulk_price3=0) OR (bulk_min2>0 AND bulk_min3>bulk_min2 AND bulk_min3<=1000 AND bulk_price3>=100 AND bulk_price3<bulk_price2))
);
CREATE TABLE IF NOT EXISTS trade_requests(
 id text PRIMARY KEY,buyer_id text NOT NULL REFERENCES accounts(id),shop_id text NOT NULL REFERENCES shops(id),product_id text NOT NULL REFERENCES products(id),product_name text NOT NULL,quantity bigint NOT NULL CHECK(quantity BETWEEN 1 AND 100000),pin text NOT NULL,notes text NOT NULL,status text NOT NULL CHECK(status IN ('requested','offered','countered','accepted','cancelled')),version bigint NOT NULL DEFAULT 1,unit_price bigint NOT NULL DEFAULT 0,freight bigint NOT NULL DEFAULT 0,counter_price bigint NOT NULL DEFAULT 0,terms text NOT NULL DEFAULT '',expires_at text,created_at text NOT NULL,updated_at text NOT NULL
);
CREATE INDEX IF NOT EXISTS trade_requests_buyer_idx ON trade_requests(buyer_id,created_at);
CREATE INDEX IF NOT EXISTS trade_requests_shop_idx ON trade_requests(shop_id,created_at);
CREATE TABLE IF NOT EXISTS business_profiles(user_id text PRIMARY KEY REFERENCES accounts(id),name text NOT NULL,gstin text NOT NULL DEFAULT '',billing_address text NOT NULL,pin text NOT NULL,updated_at text NOT NULL);

ALTER TABLE trade_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON trade_requests,business_profiles FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION swiftbasket.item_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
DECLARE p products%ROWTYPE; s shops%ROWTYPE;
BEGIN
 IF NEW.quantity<1 OR NEW.quantity>1000 THEN RAISE EXCEPTION 'invalid_quantity' USING ERRCODE='23514'; END IF;
 SELECT * INTO p FROM products WHERE id=NEW.product_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'product_unavailable' USING ERRCODE='23514'; END IF;
 SELECT * INTO s FROM shops WHERE id=p.shop_id FOR SHARE;
 IF p.stock<NEW.quantity OR NEW.quantity<p.minimum OR NEW.quantity>(CASE WHEN p.category IN ('Corrugated boxes','Packaging supplies','Disposable plates') THEN 1000 ELSE 20 END) OR (CASE WHEN p.bulk_min3>0 AND NEW.quantity>=p.bulk_min3 THEN p.bulk_price3 WHEN p.bulk_min2>0 AND NEW.quantity>=p.bulk_min2 THEN p.bulk_price2 WHEN p.bulk_min>0 AND NEW.quantity>=p.bulk_min THEN p.bulk_price ELSE p.price END)!=NEW.unit_price OR p.status!='approved' OR s.status!='approved' THEN RAISE EXCEPTION 'stock_price_or_availability_changed' USING ERRCODE='23514'; END IF;
 IF NOT EXISTS(SELECT 1 FROM fulfilments f JOIN orders o ON o.id=NEW.order_id WHERE f.id=NEW.fulfilment_id AND f.order_id=o.id AND f.shop_id=p.shop_id AND f.status='placed' AND o.status='draft' AND (p.mode!='quick' OR o.pin=s.pin)) THEN RAISE EXCEPTION 'invalid_order_item' USING ERRCODE='23514'; END IF;
 UPDATE products SET stock=stock-NEW.quantity,version=version+1 WHERE id=NEW.product_id;
 RETURN NEW;
END $$;


COMMIT;
