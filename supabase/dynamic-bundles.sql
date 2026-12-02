BEGIN;
SET LOCAL search_path=swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS bundle_components(bundle_id text NOT NULL REFERENCES products(id),component_id text NOT NULL REFERENCES products(id),quantity bigint NOT NULL CHECK(quantity BETWEEN 1 AND 1000),expected_version bigint NOT NULL,PRIMARY KEY(bundle_id,component_id),CHECK(bundle_id!=component_id));
CREATE INDEX IF NOT EXISTS bundle_component_reverse_idx ON bundle_components(component_id);
CREATE TABLE IF NOT EXISTS bundle_reservations(order_item_id text NOT NULL REFERENCES order_items(id) DEFERRABLE INITIALLY DEFERRED,component_id text NOT NULL REFERENCES products(id),quantity bigint NOT NULL CHECK(quantity>0),PRIMARY KEY(order_item_id,component_id));
ALTER TABLE bundle_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON bundle_components,bundle_reservations FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION swiftbasket.bundle_product_before() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM bundle_components WHERE component_id=OLD.id OR bundle_id=OLD.id) AND (NEW.name!=OLD.name OR NEW.shop_id!=OLD.shop_id OR NEW.category!=OLD.category OR NEW.mode!=OLD.mode OR NEW.specifications!=OLD.specifications) THEN RAISE EXCEPTION 'linked_bundle_identity_immutable' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=OLD.id) THEN NEW.stock:=COALESCE((SELECT MIN(CASE WHEN c.status='approved' THEN (c.stock-COALESCE((SELECT SUM(ws.quantity) FROM warehouse_stock ws WHERE ws.product_id=c.id),0))/bc.quantity ELSE 0 END) FROM bundle_components bc JOIN products c ON c.id=bc.component_id WHERE bc.bundle_id=OLD.id),0); END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS bundle_product_before ON products;
CREATE TRIGGER bundle_product_before BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION swiftbasket.bundle_product_before();
CREATE OR REPLACE FUNCTION swiftbasket.bundle_refresh() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
BEGIN
 UPDATE products b SET stock=COALESCE((SELECT MIN(CASE WHEN c.status='approved' THEN (c.stock-COALESCE((SELECT SUM(ws.quantity) FROM warehouse_stock ws WHERE ws.product_id=c.id),0))/bc.quantity ELSE 0 END) FROM bundle_components bc JOIN products c ON c.id=bc.component_id WHERE bc.bundle_id=b.id),0),version=b.version+1 WHERE b.id IN (SELECT bundle_id FROM bundle_components WHERE component_id=NEW.id) AND b.stock!=COALESCE((SELECT MIN(CASE WHEN c.status='approved' THEN (c.stock-COALESCE((SELECT SUM(ws.quantity) FROM warehouse_stock ws WHERE ws.product_id=c.id),0))/bc.quantity ELSE 0 END) FROM bundle_components bc JOIN products c ON c.id=bc.component_id WHERE bc.bundle_id=b.id),0);
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS bundle_refresh ON products;
CREATE TRIGGER bundle_refresh AFTER UPDATE ON products FOR EACH ROW EXECUTE FUNCTION swiftbasket.bundle_refresh();
CREATE OR REPLACE FUNCTION swiftbasket.bundle_config_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
DECLARE b products%ROWTYPE;c products%ROWTYPE;
BEGIN
 SELECT * INTO b FROM products WHERE id=NEW.bundle_id FOR UPDATE;
 SELECT * INTO c FROM products WHERE id=NEW.component_id FOR UPDATE;
 IF b.sample!=0 OR c.sample!=0 OR b.shop_id!=c.shop_id OR b.mode!=c.mode OR b.category!=c.category OR b.status NOT IN ('pending','approved') OR b.version!=NEW.expected_version OR b.stock!=0 OR c.status!='approved' OR EXISTS(SELECT 1 FROM order_items WHERE product_id=b.id) OR EXISTS(SELECT 1 FROM warehouse_stock WHERE product_id=b.id AND quantity>0) OR EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=c.id OR component_id=b.id) THEN RAISE EXCEPTION 'invalid_bundle_component' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS bundle_config_guard ON bundle_components;
CREATE TRIGGER bundle_config_guard BEFORE INSERT ON bundle_components FOR EACH ROW EXECUTE FUNCTION swiftbasket.bundle_config_guard();
CREATE OR REPLACE FUNCTION swiftbasket.bundle_warehouse_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$ BEGIN IF EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=NEW.product_id) THEN RAISE EXCEPTION 'virtual_stock_not_assignable' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS bundle_warehouse_guard ON warehouse_moves;
CREATE TRIGGER bundle_warehouse_guard BEFORE INSERT ON warehouse_moves FOR EACH ROW EXECUTE FUNCTION swiftbasket.bundle_warehouse_guard();
REVOKE ALL ON FUNCTION swiftbasket.bundle_product_before(),swiftbasket.bundle_refresh(),swiftbasket.bundle_config_guard(),swiftbasket.bundle_warehouse_guard() FROM PUBLIC,anon,authenticated;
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
 IF EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=p.id) THEN
  IF order_row.trade_request_id IS NOT NULL THEN RAISE EXCEPTION 'dynamic_bundle_trade_unsupported' USING ERRCODE='23514'; END IF;
  FOR location_row IN SELECT bc.component_id,bc.quantity,c.stock,c.status,c.shop_id,c.mode,c.category FROM bundle_components bc JOIN products c ON c.id=bc.component_id WHERE bc.bundle_id=p.id ORDER BY c.id FOR UPDATE OF c LOOP
   take_qty:=NEW.quantity*location_row.quantity;
   IF location_row.status!='approved' OR location_row.shop_id!=p.shop_id OR location_row.mode!=p.mode OR location_row.category!=p.category OR location_row.stock-COALESCE((SELECT SUM(quantity) FROM warehouse_stock WHERE product_id=location_row.component_id),0)<take_qty THEN RAISE EXCEPTION 'bundle_component_unavailable' USING ERRCODE='23514'; END IF;
   INSERT INTO bundle_reservations VALUES(NEW.id,location_row.component_id,take_qty);
   UPDATE products SET stock=stock-take_qty,version=version+1 WHERE id=location_row.component_id;
  END LOOP;
  RETURN NEW;
 END IF;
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
  UPDATE products SET stock=stock+COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.product_id=products.id AND oi.fulfilment_id=NEW.id),0),version=version+1 WHERE id IN (SELECT product_id FROM order_items WHERE fulfilment_id=NEW.id) AND NOT EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=products.id);
  UPDATE products p SET stock=p.stock+a.qty,version=p.version+1 FROM (SELECT br.component_id,SUM(br.quantity) AS qty FROM bundle_reservations br JOIN order_items oi ON oi.id=br.order_item_id WHERE oi.fulfilment_id=NEW.id GROUP BY br.component_id) a WHERE p.id=a.component_id;
  UPDATE warehouse_stock ws SET quantity=ws.quantity+a.qty FROM (SELECT wa.warehouse_id,wa.product_id,SUM(wa.quantity) AS qty FROM warehouse_allocations wa JOIN order_items oi ON oi.id=wa.order_item_id WHERE oi.fulfilment_id=NEW.id GROUP BY wa.warehouse_id,wa.product_id) a WHERE ws.warehouse_id=a.warehouse_id AND ws.product_id=a.product_id;
  UPDATE products SET version=version+1 WHERE id IN (SELECT product_id FROM order_items WHERE fulfilment_id=NEW.id) AND id IN (SELECT component_id FROM bundle_components);
  UPDATE orders SET payment_status='refund_required' WHERE id=NEW.order_id AND payment='manual_upi' AND payment_status='verified';
  UPDATE orders SET payment_status='cancelled' WHERE id=NEW.order_id AND payment='manual_upi' AND payment_status IN ('pending','rejected');
 END IF;
 RETURN NEW;
END $$;

COMMIT;
