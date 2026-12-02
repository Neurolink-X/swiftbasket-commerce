CREATE TABLE IF NOT EXISTS api_rate_limits(actor_id text NOT NULL,bucket text NOT NULL,window_start integer NOT NULL,hits integer NOT NULL CHECK(hits>0),PRIMARY KEY(actor_id,bucket));
CREATE TABLE IF NOT EXISTS suppliers(id text PRIMARY KEY,shop_id text NOT NULL REFERENCES shops(id),name text NOT NULL,contact text NOT NULL DEFAULT '',active integer NOT NULL DEFAULT 1 CHECK(active IN (0,1)),created_at text NOT NULL,UNIQUE(id,shop_id));
CREATE TABLE IF NOT EXISTS purchase_orders(id text PRIMARY KEY,shop_id text NOT NULL REFERENCES shops(id),supplier_id text NOT NULL,product_id text NOT NULL REFERENCES products(id),quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 100000),unit_cost integer NOT NULL CHECK(unit_cost BETWEEN 0 AND 100000000),status text NOT NULL CHECK(status IN ('draft','ordered','received','cancelled')),version integer NOT NULL DEFAULT 1,created_at text NOT NULL,updated_at text NOT NULL,received_at text,FOREIGN KEY(supplier_id,shop_id) REFERENCES suppliers(id,shop_id));
CREATE INDEX IF NOT EXISTS suppliers_shop_idx ON suppliers(shop_id);
CREATE INDEX IF NOT EXISTS purchase_orders_shop_idx ON purchase_orders(shop_id,created_at);
CREATE INDEX IF NOT EXISTS purchase_orders_supplier_idx ON purchase_orders(supplier_id,shop_id);
CREATE INDEX IF NOT EXISTS purchase_orders_product_idx ON purchase_orders(product_id);

CREATE TRIGGER purchase_receipt_guard BEFORE UPDATE OF status ON purchase_orders WHEN NEW.status!=OLD.status BEGIN
 SELECT CASE WHEN NOT ((OLD.status='draft' AND NEW.status IN ('ordered','cancelled')) OR (OLD.status='ordered' AND NEW.status IN ('received','cancelled'))) THEN RAISE(ABORT,'invalid_purchase_transition') END;
 SELECT CASE WHEN NEW.status='received' AND NOT EXISTS(SELECT 1 FROM products WHERE id=OLD.product_id AND shop_id=OLD.shop_id AND sample=0 AND stock<=100000-OLD.quantity) THEN RAISE(ABORT,'purchase_stock_limit_or_product_unavailable') END;
END;
CREATE TRIGGER purchase_receipt_stock AFTER UPDATE OF status ON purchase_orders WHEN NEW.status='received' AND OLD.status='ordered' BEGIN
 UPDATE products SET stock=stock+OLD.quantity,version=version+1 WHERE id=OLD.product_id AND shop_id=OLD.shop_id;
END;
