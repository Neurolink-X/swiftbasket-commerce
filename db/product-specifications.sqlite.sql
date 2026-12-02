ALTER TABLE products ADD COLUMN specifications text NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN variant_group text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN minimum integer NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN bulk_min integer NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN bulk_price integer NOT NULL DEFAULT 0;
DROP TRIGGER cart_insert_guard;
DROP TRIGGER cart_update_guard;
DROP TRIGGER order_item_guard;
CREATE TRIGGER cart_insert_guard BEFORE INSERT ON carts BEGIN
 SELECT CASE WHEN NEW.quantity < 1 OR NEW.quantity > 1000 OR typeof(NEW.quantity) != 'integer' THEN RAISE(ABORT,'invalid_quantity') END;
END;
--> statement-breakpoint
CREATE TRIGGER cart_update_guard BEFORE UPDATE ON carts BEGIN
 SELECT CASE WHEN NEW.quantity < 1 OR NEW.quantity > 1000 OR typeof(NEW.quantity) != 'integer' THEN RAISE(ABORT,'invalid_quantity') END;
END;
--> statement-breakpoint
CREATE TRIGGER order_item_guard BEFORE INSERT ON order_items BEGIN
 SELECT CASE WHEN NEW.quantity < 1 OR NEW.quantity > 1000 OR typeof(NEW.quantity) != 'integer' THEN RAISE(ABORT,'invalid_quantity') END;
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM products p JOIN shops s ON s.id=p.shop_id JOIN fulfilments f ON f.id=NEW.fulfilment_id JOIN orders o ON o.id=NEW.order_id
  WHERE p.id=NEW.product_id AND p.status='approved' AND s.status='approved' AND p.stock>=NEW.quantity AND NEW.quantity>=p.minimum AND NEW.quantity<=CASE WHEN p.category IN ('Corrugated boxes','Packaging supplies','Disposable plates') THEN 1000 ELSE 20 END AND (CASE WHEN p.bulk_min>0 AND NEW.quantity>=p.bulk_min THEN p.bulk_price ELSE p.price END)=NEW.unit_price
   AND f.shop_id=p.shop_id AND f.order_id=o.id AND o.status='draft' AND f.status='placed' AND (p.mode!='quick' OR s.pin=o.pin)
 ) THEN RAISE(ABORT,'stock_price_or_availability_changed') END;
END;
--> statement-breakpoint

