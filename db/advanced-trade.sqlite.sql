ALTER TABLE products ADD COLUMN bulk_min2 integer NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN bulk_price2 integer NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN bulk_min3 integer NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN bulk_price3 integer NOT NULL DEFAULT 0;
DROP TRIGGER order_item_guard;
CREATE TRIGGER order_item_guard BEFORE INSERT ON order_items BEGIN
 SELECT CASE WHEN NEW.quantity < 1 OR NEW.quantity > 1000 OR typeof(NEW.quantity) != 'integer' THEN RAISE(ABORT,'invalid_quantity') END;
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM products p JOIN shops s ON s.id=p.shop_id JOIN fulfilments f ON f.id=NEW.fulfilment_id JOIN orders o ON o.id=NEW.order_id
  WHERE p.id=NEW.product_id AND p.status='approved' AND s.status='approved' AND p.stock>=NEW.quantity AND NEW.quantity>=p.minimum AND NEW.quantity<=CASE WHEN p.category IN ('Corrugated boxes','Packaging supplies','Disposable plates') THEN 1000 ELSE 20 END AND (CASE WHEN p.bulk_min3>0 AND NEW.quantity>=p.bulk_min3 THEN p.bulk_price3 WHEN p.bulk_min2>0 AND NEW.quantity>=p.bulk_min2 THEN p.bulk_price2 WHEN p.bulk_min>0 AND NEW.quantity>=p.bulk_min THEN p.bulk_price ELSE p.price END)=NEW.unit_price
   AND f.shop_id=p.shop_id AND f.order_id=o.id AND o.status='draft' AND f.status='placed' AND (p.mode!='quick' OR s.pin=o.pin)
 ) THEN RAISE(ABORT,'stock_price_or_availability_changed') END;
END;
--> statement-breakpoint


CREATE TABLE IF NOT EXISTS trade_requests(
 id text PRIMARY KEY,buyer_id text NOT NULL REFERENCES accounts(id),shop_id text NOT NULL REFERENCES shops(id),product_id text NOT NULL REFERENCES products(id),product_name text NOT NULL,quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 100000),pin text NOT NULL,notes text NOT NULL,status text NOT NULL CHECK(status IN ('requested','offered','countered','accepted','cancelled')),version integer NOT NULL DEFAULT 1,unit_price integer NOT NULL DEFAULT 0,freight integer NOT NULL DEFAULT 0,counter_price integer NOT NULL DEFAULT 0,terms text NOT NULL DEFAULT '',expires_at text,created_at text NOT NULL,updated_at text NOT NULL
);
CREATE INDEX IF NOT EXISTS trade_requests_buyer_idx ON trade_requests(buyer_id,created_at);
CREATE INDEX IF NOT EXISTS trade_requests_shop_idx ON trade_requests(shop_id,created_at);
CREATE TABLE IF NOT EXISTS business_profiles(user_id text PRIMARY KEY REFERENCES accounts(id),name text NOT NULL,gstin text NOT NULL DEFAULT '',billing_address text NOT NULL,pin text NOT NULL,updated_at text NOT NULL);

