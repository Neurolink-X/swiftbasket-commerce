-- Run after schema.sql and platform.sql on the isolated SwiftBasket database.
BEGIN;
ALTER TABLE swiftbasket.products ADD COLUMN IF NOT EXISTS specifications text NOT NULL DEFAULT '{}';
ALTER TABLE swiftbasket.products ADD COLUMN IF NOT EXISTS variant_group text NOT NULL DEFAULT '';
ALTER TABLE swiftbasket.products ADD COLUMN IF NOT EXISTS minimum bigint NOT NULL DEFAULT 1;
ALTER TABLE swiftbasket.products ADD COLUMN IF NOT EXISTS bulk_min bigint NOT NULL DEFAULT 0;
ALTER TABLE swiftbasket.products ADD COLUMN IF NOT EXISTS bulk_price bigint NOT NULL DEFAULT 0;
ALTER TABLE swiftbasket.products DROP CONSTRAINT IF EXISTS product_trade_rules;
ALTER TABLE swiftbasket.products ADD CONSTRAINT product_trade_rules CHECK (
 minimum>=1 AND minimum<=CASE WHEN category IN ('Corrugated boxes','Packaging supplies','Disposable plates') THEN 1000 ELSE 1 END
 AND ((bulk_min=0 AND bulk_price=0) OR (category IN ('Corrugated boxes','Packaging supplies','Disposable plates') AND bulk_min>=GREATEST(minimum,2) AND bulk_min<=1000 AND bulk_price>=100 AND bulk_price<price))
 AND length(variant_group)<=80 AND length(specifications)<=4000
);
CREATE INDEX IF NOT EXISTS products_variant_group_idx ON swiftbasket.products(shop_id,category,variant_group) WHERE variant_group<>'';
CREATE OR REPLACE FUNCTION swiftbasket.cart_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
BEGIN IF NEW.quantity<1 OR NEW.quantity>1000 THEN RAISE EXCEPTION 'invalid_quantity' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;

CREATE OR REPLACE FUNCTION swiftbasket.item_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
DECLARE p products%ROWTYPE; s shops%ROWTYPE;
BEGIN
 IF NEW.quantity<1 OR NEW.quantity>1000 THEN RAISE EXCEPTION 'invalid_quantity' USING ERRCODE='23514'; END IF;
 SELECT * INTO p FROM products WHERE id=NEW.product_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'product_unavailable' USING ERRCODE='23514'; END IF;
 SELECT * INTO s FROM shops WHERE id=p.shop_id FOR SHARE;
 IF p.stock<NEW.quantity OR NEW.quantity<p.minimum OR NEW.quantity>(CASE WHEN p.category IN ('Corrugated boxes','Packaging supplies','Disposable plates') THEN 1000 ELSE 20 END) OR (CASE WHEN p.bulk_min>0 AND NEW.quantity>=p.bulk_min THEN p.bulk_price ELSE p.price END)!=NEW.unit_price OR p.status!='approved' OR s.status!='approved' THEN RAISE EXCEPTION 'stock_price_or_availability_changed' USING ERRCODE='23514'; END IF;
 IF NOT EXISTS(SELECT 1 FROM fulfilments f JOIN orders o ON o.id=NEW.order_id WHERE f.id=NEW.fulfilment_id AND f.order_id=o.id AND f.shop_id=p.shop_id AND f.status='placed' AND o.status='draft' AND (p.mode!='quick' OR o.pin=s.pin)) THEN RAISE EXCEPTION 'invalid_order_item' USING ERRCODE='23514'; END IF;
 UPDATE products SET stock=stock-NEW.quantity,version=version+1 WHERE id=NEW.product_id;
 RETURN NEW;
END $$;

COMMIT;
