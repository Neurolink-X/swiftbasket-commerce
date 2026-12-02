CREATE TABLE IF NOT EXISTS warehouses(id text PRIMARY KEY,shop_id text NOT NULL REFERENCES shops(id),name text NOT NULL,pin text NOT NULL,created_at text NOT NULL,UNIQUE(shop_id,name),UNIQUE(id,shop_id));
CREATE TABLE IF NOT EXISTS warehouse_stock(warehouse_id text NOT NULL REFERENCES warehouses(id),product_id text NOT NULL REFERENCES products(id),quantity integer NOT NULL CHECK(quantity>=0),PRIMARY KEY(warehouse_id,product_id));
CREATE INDEX IF NOT EXISTS warehouse_stock_product_idx ON warehouse_stock(product_id);
CREATE TABLE IF NOT EXISTS warehouse_moves(id text PRIMARY KEY,warehouse_id text NOT NULL REFERENCES warehouses(id),product_id text NOT NULL REFERENCES products(id),shop_id text NOT NULL REFERENCES shops(id),quantity integer NOT NULL CHECK(quantity BETWEEN 0 AND 100000),expected_version integer NOT NULL,actor_id text NOT NULL REFERENCES accounts(id),created_at text NOT NULL);
CREATE INDEX IF NOT EXISTS warehouse_moves_product_idx ON warehouse_moves(product_id,created_at);
CREATE INDEX IF NOT EXISTS warehouse_moves_shop_idx ON warehouse_moves(shop_id,created_at);
CREATE TABLE IF NOT EXISTS warehouse_allocations(order_item_id text NOT NULL REFERENCES order_items(id) DEFERRABLE INITIALLY DEFERRED,warehouse_id text NOT NULL REFERENCES warehouses(id),product_id text NOT NULL REFERENCES products(id),quantity integer NOT NULL CHECK(quantity>0),PRIMARY KEY(order_item_id,warehouse_id));
CREATE INDEX IF NOT EXISTS warehouse_allocations_product_idx ON warehouse_allocations(product_id);

CREATE TRIGGER warehouse_product_guard BEFORE UPDATE ON products BEGIN
 SELECT CASE WHEN NEW.stock<COALESCE((SELECT SUM(quantity) FROM warehouse_stock WHERE product_id=NEW.id),0) OR (NEW.shop_id!=OLD.shop_id AND EXISTS(SELECT 1 FROM warehouse_stock WHERE product_id=NEW.id)) THEN RAISE(ABORT,'release_warehouse_stock_before_reducing_total') END;
END;
CREATE TRIGGER warehouse_move_guard BEFORE INSERT ON warehouse_moves BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM products p JOIN warehouses w ON w.id=NEW.warehouse_id AND w.shop_id=p.shop_id WHERE p.id=NEW.product_id AND p.shop_id=NEW.shop_id AND p.sample=0 AND p.version=NEW.expected_version AND p.stock>=NEW.quantity+COALESCE((SELECT SUM(quantity) FROM warehouse_stock WHERE product_id=p.id AND warehouse_id!=w.id),0)) THEN RAISE(ABORT,'warehouse_stock_or_version_changed') END;
 INSERT INTO warehouse_stock(warehouse_id,product_id,quantity) VALUES(NEW.warehouse_id,NEW.product_id,NEW.quantity) ON CONFLICT(warehouse_id,product_id) DO UPDATE SET quantity=excluded.quantity;
 UPDATE products SET version=version+1 WHERE id=NEW.product_id;
END;
DROP TRIGGER order_item_reserve;
CREATE TRIGGER order_item_reserve AFTER INSERT ON order_items BEGIN
 INSERT INTO warehouse_allocations(order_item_id,warehouse_id,product_id,quantity)
 SELECT NEW.id,warehouse_id,NEW.product_id,MIN(quantity,NEW.quantity-prior) FROM (
 SELECT ws.warehouse_id,ws.quantity,COALESCE(SUM(ws.quantity) OVER(ORDER BY (w.pin=o.pin) DESC,ws.warehouse_id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS prior
 FROM warehouse_stock ws JOIN warehouses w ON w.id=ws.warehouse_id JOIN orders o ON o.id=NEW.order_id JOIN products p ON p.id=NEW.product_id WHERE ws.product_id=NEW.product_id AND ws.quantity>0 AND w.shop_id=p.shop_id
 ) WHERE prior<NEW.quantity;
 UPDATE warehouse_stock SET quantity=quantity-(SELECT wa.quantity FROM warehouse_allocations wa WHERE wa.order_item_id=NEW.id AND wa.warehouse_id=warehouse_stock.warehouse_id) WHERE product_id=NEW.product_id AND warehouse_id IN (SELECT warehouse_id FROM warehouse_allocations WHERE order_item_id=NEW.id);
 UPDATE products SET stock=stock-NEW.quantity,version=version+1 WHERE id=NEW.product_id;
END;
DROP TRIGGER fulfilment_restock;
CREATE TRIGGER fulfilment_restock AFTER UPDATE OF status ON fulfilments WHEN OLD.status!='cancelled' AND NEW.status='cancelled' BEGIN
 UPDATE products SET stock=stock+COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.product_id=products.id AND oi.fulfilment_id=NEW.id),0),version=version+1 WHERE id IN (SELECT product_id FROM order_items WHERE fulfilment_id=NEW.id);
 UPDATE warehouse_stock SET quantity=quantity+COALESCE((SELECT SUM(wa.quantity) FROM warehouse_allocations wa JOIN order_items oi ON oi.id=wa.order_item_id WHERE oi.fulfilment_id=NEW.id AND wa.warehouse_id=warehouse_stock.warehouse_id AND wa.product_id=warehouse_stock.product_id),0) WHERE product_id IN (SELECT product_id FROM order_items WHERE fulfilment_id=NEW.id);
END;
