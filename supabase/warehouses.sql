-- Partition the existing sellable stock; never add a second inventory balance.
BEGIN;
SET LOCAL search_path=swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS warehouses(id text PRIMARY KEY,shop_id text NOT NULL REFERENCES shops(id),name text NOT NULL,pin text NOT NULL,created_at text NOT NULL,UNIQUE(shop_id,name),UNIQUE(id,shop_id));
CREATE TABLE IF NOT EXISTS warehouse_stock(warehouse_id text NOT NULL REFERENCES warehouses(id),product_id text NOT NULL REFERENCES products(id),quantity bigint NOT NULL CHECK(quantity>=0),PRIMARY KEY(warehouse_id,product_id));
CREATE INDEX IF NOT EXISTS warehouse_stock_product_idx ON warehouse_stock(product_id);
CREATE TABLE IF NOT EXISTS warehouse_moves(id text PRIMARY KEY,warehouse_id text NOT NULL REFERENCES warehouses(id),product_id text NOT NULL REFERENCES products(id),shop_id text NOT NULL REFERENCES shops(id),quantity bigint NOT NULL CHECK(quantity BETWEEN 0 AND 100000),expected_version bigint NOT NULL,actor_id text NOT NULL REFERENCES accounts(id),created_at text NOT NULL);
CREATE INDEX IF NOT EXISTS warehouse_moves_product_idx ON warehouse_moves(product_id,created_at);
CREATE INDEX IF NOT EXISTS warehouse_moves_shop_idx ON warehouse_moves(shop_id,created_at);
CREATE TABLE IF NOT EXISTS warehouse_allocations(order_item_id text NOT NULL REFERENCES order_items(id) DEFERRABLE INITIALLY DEFERRED,warehouse_id text NOT NULL REFERENCES warehouses(id),product_id text NOT NULL REFERENCES products(id),quantity bigint NOT NULL CHECK(quantity>0),PRIMARY KEY(order_item_id,warehouse_id));
CREATE INDEX IF NOT EXISTS warehouse_allocations_product_idx ON warehouse_allocations(product_id);

ALTER TABLE warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouse_stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouse_moves ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouse_allocations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON warehouses,warehouse_stock,warehouse_moves,warehouse_allocations FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION swiftbasket.warehouse_product_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
BEGIN
 IF NEW.stock<COALESCE((SELECT SUM(quantity) FROM warehouse_stock WHERE product_id=NEW.id),0) OR (NEW.shop_id!=OLD.shop_id AND EXISTS(SELECT 1 FROM warehouse_stock WHERE product_id=NEW.id)) THEN RAISE EXCEPTION 'release_warehouse_stock_before_reducing_total' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS warehouse_product_guard ON products;
CREATE TRIGGER warehouse_product_guard BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION swiftbasket.warehouse_product_guard();
CREATE OR REPLACE FUNCTION swiftbasket.warehouse_move_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
DECLARE p products%ROWTYPE; other_qty bigint;
BEGIN
 SELECT * INTO p FROM products WHERE id=NEW.product_id AND shop_id=NEW.shop_id AND sample=0 FOR UPDATE;
 IF NOT FOUND OR p.version!=NEW.expected_version OR NOT EXISTS(SELECT 1 FROM warehouses WHERE id=NEW.warehouse_id AND shop_id=NEW.shop_id) THEN RAISE EXCEPTION 'warehouse_stock_or_version_changed' USING ERRCODE='23514'; END IF;
 SELECT COALESCE(SUM(quantity),0) INTO other_qty FROM warehouse_stock WHERE product_id=p.id AND warehouse_id!=NEW.warehouse_id;
 IF other_qty+NEW.quantity>p.stock THEN RAISE EXCEPTION 'warehouse_allocation_exceeds_stock' USING ERRCODE='23514'; END IF;
 INSERT INTO warehouse_stock(warehouse_id,product_id,quantity) VALUES(NEW.warehouse_id,p.id,NEW.quantity) ON CONFLICT(warehouse_id,product_id) DO UPDATE SET quantity=excluded.quantity;
 UPDATE products SET version=version+1 WHERE id=p.id;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS warehouse_move_guard ON warehouse_moves;
CREATE TRIGGER warehouse_move_guard BEFORE INSERT ON warehouse_moves FOR EACH ROW EXECUTE FUNCTION swiftbasket.warehouse_move_guard();
CREATE OR REPLACE FUNCTION swiftbasket.item_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
DECLARE p products%ROWTYPE; s shops%ROWTYPE; order_row orders%ROWTYPE; r trade_requests%ROWTYPE; location_row record; remaining bigint; take_qty bigint;
BEGIN
 IF NEW.quantity<1 OR NEW.quantity>100000 THEN RAISE EXCEPTION 'invalid_quantity' USING ERRCODE='23514'; END IF;
 SELECT * INTO p FROM products WHERE id=NEW.product_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'product_unavailable' USING ERRCODE='23514'; END IF;
 SELECT * INTO s FROM shops WHERE id=p.shop_id FOR SHARE;
 SELECT * INTO order_row FROM orders WHERE id=NEW.order_id;
 IF p.stock<NEW.quantity OR NEW.quantity<p.minimum OR p.status!='approved' OR s.status!='approved' THEN RAISE EXCEPTION 'stock_or_availability_changed' USING ERRCODE='23514'; END IF;
 IF order_row.trade_request_id IS NOT NULL THEN
  SELECT * INTO r FROM trade_requests WHERE id=order_row.trade_request_id FOR SHARE;
  IF NOT FOUND OR r.status!='accepted' OR r.buyer_id!=order_row.user_id OR r.shop_id!=p.shop_id OR r.product_id!=p.id OR r.quantity!=NEW.quantity OR r.unit_price!=NEW.unit_price OR r.pin!=order_row.pin OR r.expires_at IS NULL OR r.expires_at::timestamptz<=CURRENT_TIMESTAMP OR p.sample!=0 OR p.category NOT IN ('Corrugated boxes','Packaging supplies','Disposable plates') THEN RAISE EXCEPTION 'invalid_trade_item' USING ERRCODE='23514'; END IF;
 ELSE
  IF NEW.quantity>(CASE WHEN p.category IN ('Corrugated boxes','Packaging supplies','Disposable plates') THEN 1000 ELSE 20 END) OR (CASE WHEN p.bulk_min3>0 AND NEW.quantity>=p.bulk_min3 THEN p.bulk_price3 WHEN p.bulk_min2>0 AND NEW.quantity>=p.bulk_min2 THEN p.bulk_price2 WHEN p.bulk_min>0 AND NEW.quantity>=p.bulk_min THEN p.bulk_price ELSE p.price END)!=NEW.unit_price THEN RAISE EXCEPTION 'stock_price_or_availability_changed' USING ERRCODE='23514'; END IF;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM fulfilments f JOIN orders o ON o.id=NEW.order_id WHERE f.id=NEW.fulfilment_id AND f.order_id=o.id AND f.shop_id=p.shop_id AND f.status='placed' AND o.status='draft' AND (p.mode!='quick' OR o.pin=s.pin)) THEN RAISE EXCEPTION 'invalid_order_item' USING ERRCODE='23514'; END IF;
 -- Product row lock above serializes allocation, stock adjustments and checkout.
 remaining:=NEW.quantity;
 FOR location_row IN SELECT ws.warehouse_id,ws.quantity FROM warehouse_stock ws JOIN warehouses w ON w.id=ws.warehouse_id WHERE ws.product_id=p.id AND ws.quantity>0 AND w.shop_id=p.shop_id ORDER BY (w.pin=order_row.pin) DESC,ws.warehouse_id FOR UPDATE OF ws LOOP
  EXIT WHEN remaining=0;
  take_qty:=LEAST(remaining,location_row.quantity);
  INSERT INTO warehouse_allocations(order_item_id,warehouse_id,product_id,quantity) VALUES(NEW.id,location_row.warehouse_id,p.id,take_qty);
  UPDATE warehouse_stock SET quantity=quantity-take_qty WHERE warehouse_id=location_row.warehouse_id AND product_id=p.id;
  remaining:=remaining-take_qty;
 END LOOP;
 UPDATE products SET stock=stock-NEW.quantity,version=version+1 WHERE id=NEW.product_id;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION swiftbasket.fulfilment_after() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
BEGIN
 IF NEW.status=OLD.status THEN RETURN NEW; END IF;
 INSERT INTO order_events(order_id,fulfilment_id,status,created_at) VALUES(NEW.order_id,NEW.id,NEW.status,NEW.updated_at);
 IF NEW.status='cancelled' THEN
  UPDATE products SET stock=stock+COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.product_id=products.id AND oi.fulfilment_id=NEW.id),0),version=version+1 WHERE id IN (SELECT product_id FROM order_items WHERE fulfilment_id=NEW.id);
  UPDATE warehouse_stock ws SET quantity=ws.quantity+a.qty FROM (SELECT wa.warehouse_id,wa.product_id,SUM(wa.quantity) AS qty FROM warehouse_allocations wa JOIN order_items oi ON oi.id=wa.order_item_id WHERE oi.fulfilment_id=NEW.id GROUP BY wa.warehouse_id,wa.product_id) a WHERE ws.warehouse_id=a.warehouse_id AND ws.product_id=a.product_id;
  UPDATE orders SET payment_status='refund_required' WHERE id=NEW.order_id AND payment='manual_upi' AND payment_status='verified';
  UPDATE orders SET payment_status='cancelled' WHERE id=NEW.order_id AND payment='manual_upi' AND payment_status IN ('pending','rejected');
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION swiftbasket.warehouse_product_guard(),swiftbasket.warehouse_move_guard() FROM PUBLIC,anon,authenticated;
COMMIT;
