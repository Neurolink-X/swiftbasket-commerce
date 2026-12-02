CREATE TABLE IF NOT EXISTS bundle_components(bundle_id text NOT NULL REFERENCES products(id),component_id text NOT NULL REFERENCES products(id),quantity bigint NOT NULL CHECK(quantity BETWEEN 1 AND 1000),expected_version bigint NOT NULL,PRIMARY KEY(bundle_id,component_id),CHECK(bundle_id!=component_id));
CREATE INDEX IF NOT EXISTS bundle_component_reverse_idx ON bundle_components(component_id);
CREATE TABLE IF NOT EXISTS bundle_reservations(order_item_id text NOT NULL REFERENCES order_items(id) DEFERRABLE INITIALLY DEFERRED,component_id text NOT NULL REFERENCES products(id),quantity bigint NOT NULL CHECK(quantity>0),PRIMARY KEY(order_item_id,component_id));
CREATE TRIGGER bundle_config_guard BEFORE INSERT ON bundle_components BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM products b JOIN products c ON c.id=NEW.component_id WHERE b.id=NEW.bundle_id AND b.sample=0 AND c.sample=0 AND b.shop_id=c.shop_id AND b.mode=c.mode AND b.category=c.category AND b.status IN ('pending','approved') AND b.version=NEW.expected_version AND b.stock=0 AND c.status='approved') OR EXISTS(SELECT 1 FROM order_items WHERE product_id=NEW.bundle_id) OR EXISTS(SELECT 1 FROM warehouse_stock WHERE product_id=NEW.bundle_id AND quantity>0) OR EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=NEW.component_id OR component_id=NEW.bundle_id) THEN RAISE(ABORT,'invalid_bundle_component') END;
END;
CREATE TRIGGER bundle_identity_guard BEFORE UPDATE ON products WHEN EXISTS(SELECT 1 FROM bundle_components WHERE component_id=OLD.id OR bundle_id=OLD.id) BEGIN
 SELECT CASE WHEN NEW.name!=OLD.name OR NEW.shop_id!=OLD.shop_id OR NEW.category!=OLD.category OR NEW.mode!=OLD.mode OR NEW.specifications!=OLD.specifications THEN RAISE(ABORT,'linked_bundle_identity_immutable') END;
END;
CREATE TRIGGER bundle_refresh AFTER UPDATE ON products BEGIN
 UPDATE products SET stock=COALESCE((SELECT MIN(CASE WHEN c.status='approved' THEN (c.stock-COALESCE((SELECT SUM(ws.quantity) FROM warehouse_stock ws WHERE ws.product_id=c.id),0))/bc.quantity ELSE 0 END) FROM bundle_components bc JOIN products c ON c.id=bc.component_id WHERE bc.bundle_id=products.id),0),version=version+1 WHERE (id IN (SELECT bundle_id FROM bundle_components WHERE component_id=NEW.id) OR id=NEW.id AND EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=NEW.id)) AND stock!=COALESCE((SELECT MIN(CASE WHEN c.status='approved' THEN (c.stock-COALESCE((SELECT SUM(ws.quantity) FROM warehouse_stock ws WHERE ws.product_id=c.id),0))/bc.quantity ELSE 0 END) FROM bundle_components bc JOIN products c ON c.id=bc.component_id WHERE bc.bundle_id=products.id),0);
END;
CREATE TRIGGER bundle_warehouse_guard BEFORE INSERT ON warehouse_moves WHEN EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=NEW.product_id) BEGIN SELECT RAISE(ABORT,'virtual_stock_not_assignable'); END;
DROP TRIGGER order_item_reserve;
CREATE TRIGGER order_item_reserve AFTER INSERT ON order_items BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM bundle_components bc JOIN products c ON c.id=bc.component_id JOIN products b ON b.id=bc.bundle_id WHERE bc.bundle_id=NEW.product_id AND (c.status!='approved' OR c.shop_id!=b.shop_id OR c.mode!=b.mode OR c.category!=b.category OR c.stock-COALESCE((SELECT SUM(quantity) FROM warehouse_stock WHERE product_id=c.id),0)<NEW.quantity*bc.quantity)) OR (EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=NEW.product_id) AND EXISTS(SELECT 1 FROM orders WHERE id=NEW.order_id AND trade_request_id IS NOT NULL)) THEN RAISE(ABORT,'bundle_component_unavailable') END;
 INSERT INTO bundle_reservations SELECT NEW.id,component_id,quantity*NEW.quantity FROM bundle_components WHERE bundle_id=NEW.product_id;
 UPDATE products SET stock=stock-(SELECT quantity FROM bundle_reservations WHERE order_item_id=NEW.id AND component_id=products.id),version=version+1 WHERE id IN (SELECT component_id FROM bundle_reservations WHERE order_item_id=NEW.id);
 INSERT INTO warehouse_allocations(order_item_id,warehouse_id,product_id,quantity)
 SELECT NEW.id,warehouse_id,NEW.product_id,MIN(quantity,NEW.quantity-prior) FROM (
 SELECT ws.warehouse_id,ws.quantity,COALESCE(SUM(ws.quantity) OVER(ORDER BY (w.pin=o.pin) DESC,ws.warehouse_id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS prior
 FROM warehouse_stock ws JOIN warehouses w ON w.id=ws.warehouse_id JOIN orders o ON o.id=NEW.order_id JOIN products p ON p.id=NEW.product_id WHERE ws.product_id=NEW.product_id AND ws.quantity>0 AND w.shop_id=p.shop_id
 ) WHERE prior<NEW.quantity;
 UPDATE warehouse_stock SET quantity=quantity-(SELECT wa.quantity FROM warehouse_allocations wa WHERE wa.order_item_id=NEW.id AND wa.warehouse_id=warehouse_stock.warehouse_id) WHERE product_id=NEW.product_id AND warehouse_id IN (SELECT warehouse_id FROM warehouse_allocations WHERE order_item_id=NEW.id);
 UPDATE products SET stock=stock-NEW.quantity,version=version+1 WHERE id=NEW.product_id AND NOT EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=NEW.product_id);
END;
DROP TRIGGER fulfilment_restock;
CREATE TRIGGER fulfilment_restock AFTER UPDATE OF status ON fulfilments WHEN OLD.status!='cancelled' AND NEW.status='cancelled' BEGIN
 UPDATE products SET stock=stock+COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.product_id=products.id AND oi.fulfilment_id=NEW.id),0),version=version+1 WHERE id IN (SELECT product_id FROM order_items WHERE fulfilment_id=NEW.id) AND NOT EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=products.id);
 UPDATE products SET stock=stock+COALESCE((SELECT SUM(br.quantity) FROM bundle_reservations br JOIN order_items oi ON oi.id=br.order_item_id WHERE oi.fulfilment_id=NEW.id AND br.component_id=products.id),0),version=version+1 WHERE id IN (SELECT br.component_id FROM bundle_reservations br JOIN order_items oi ON oi.id=br.order_item_id WHERE oi.fulfilment_id=NEW.id);
 UPDATE warehouse_stock SET quantity=quantity+COALESCE((SELECT SUM(wa.quantity) FROM warehouse_allocations wa JOIN order_items oi ON oi.id=wa.order_item_id WHERE oi.fulfilment_id=NEW.id AND wa.warehouse_id=warehouse_stock.warehouse_id AND wa.product_id=warehouse_stock.product_id),0) WHERE product_id IN (SELECT product_id FROM order_items WHERE fulfilment_id=NEW.id);
 UPDATE products SET version=version+1 WHERE id IN (SELECT product_id FROM order_items WHERE fulfilment_id=NEW.id) AND id IN (SELECT component_id FROM bundle_components);
END;
