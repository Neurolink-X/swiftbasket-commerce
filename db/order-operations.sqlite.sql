ALTER TABLE orders ADD COLUMN trade_request_id text REFERENCES trade_requests(id);
CREATE UNIQUE INDEX orders_trade_request_unique ON orders(trade_request_id);
ALTER TABLE fulfilments ADD COLUMN carrier text NOT NULL DEFAULT '';
ALTER TABLE fulfilments ADD COLUMN tracking_reference text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS return_requests(
 id text PRIMARY KEY,order_item_id text NOT NULL UNIQUE REFERENCES order_items(id),order_id text NOT NULL REFERENCES orders(id),buyer_id text NOT NULL REFERENCES accounts(id),shop_id text NOT NULL REFERENCES shops(id),product_name text NOT NULL,quantity integer NOT NULL CHECK(quantity>0),kind text NOT NULL CHECK(kind IN ('return','exchange','damaged','missing','wrong','defective','not_as_described','late')),reason text NOT NULL,status text NOT NULL CHECK(status IN ('requested','approved','received','rejected','resolved')),note text NOT NULL DEFAULT '',version integer NOT NULL DEFAULT 1,created_at text NOT NULL,updated_at text NOT NULL
);
CREATE INDEX IF NOT EXISTS return_requests_buyer_idx ON return_requests(buyer_id,created_at);
CREATE INDEX IF NOT EXISTS return_requests_shop_idx ON return_requests(shop_id,created_at);

DROP TRIGGER order_item_guard;
CREATE TRIGGER order_item_guard BEFORE INSERT ON order_items BEGIN
 SELECT CASE WHEN NEW.quantity < 1 OR NEW.quantity > 100000 OR typeof(NEW.quantity) != 'integer' THEN RAISE(ABORT,'invalid_quantity') END;
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM products p JOIN shops s ON s.id=p.shop_id JOIN fulfilments f ON f.id=NEW.fulfilment_id JOIN orders o ON o.id=NEW.order_id
  WHERE p.id=NEW.product_id AND p.status='approved' AND s.status='approved' AND p.stock>=NEW.quantity AND NEW.quantity>=p.minimum AND ((o.trade_request_id IS NULL AND NEW.quantity<=CASE WHEN p.category IN ('Corrugated boxes','Packaging supplies','Disposable plates') THEN 1000 ELSE 20 END AND (CASE WHEN p.bulk_min3>0 AND NEW.quantity>=p.bulk_min3 THEN p.bulk_price3 WHEN p.bulk_min2>0 AND NEW.quantity>=p.bulk_min2 THEN p.bulk_price2 WHEN p.bulk_min>0 AND NEW.quantity>=p.bulk_min THEN p.bulk_price ELSE p.price END)=NEW.unit_price) OR (o.trade_request_id IS NOT NULL AND p.sample=0 AND p.category IN ('Corrugated boxes','Packaging supplies','Disposable plates') AND EXISTS(SELECT 1 FROM trade_requests r WHERE r.id=o.trade_request_id AND r.status='accepted' AND r.buyer_id=o.user_id AND r.shop_id=p.shop_id AND r.product_id=p.id AND r.quantity=NEW.quantity AND r.unit_price=NEW.unit_price AND r.pin=o.pin AND julianday(r.expires_at)>julianday('now'))))
   AND f.shop_id=p.shop_id AND f.order_id=o.id AND o.status='draft' AND f.status='placed' AND (p.mode!='quick' OR s.pin=o.pin)
 ) THEN RAISE(ABORT,'stock_price_or_availability_changed') END;
END;
--> statement-breakpoint



DROP TRIGGER order_place_guard;
CREATE TRIGGER order_place_guard BEFORE UPDATE OF status ON orders WHEN NEW.status='placed' BEGIN
 SELECT CASE WHEN OLD.status!='draft' OR NOT EXISTS(SELECT 1 FROM order_items WHERE order_id=NEW.id) THEN RAISE(ABORT,'invalid_order_state') END;
 SELECT CASE WHEN NEW.subtotal!=(SELECT SUM(quantity*unit_price) FROM order_items WHERE order_id=NEW.id) THEN RAISE(ABORT,'invalid_subtotal') END;
 SELECT CASE WHEN ((NEW.trade_request_id IS NULL AND NEW.delivery!=(CASE WHEN NEW.subtotal<49900 THEN 3500 ELSE 0 END)) OR (NEW.trade_request_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM trade_requests r WHERE r.id=NEW.trade_request_id AND r.status='accepted' AND r.buyer_id=NEW.user_id AND r.pin=NEW.pin AND julianday(r.expires_at)>julianday('now') AND r.freight=NEW.delivery AND r.quantity*r.unit_price=NEW.subtotal AND NEW.coupon IS NULL AND NEW.discount=0 AND NEW.payment IN ('cod','manual_upi') AND (SELECT COUNT(*) FROM order_items WHERE order_id=NEW.id)=1))) THEN RAISE(ABORT,'invalid_delivery') END;
 SELECT CASE WHEN NEW.coupon IS NOT NULL AND NOT EXISTS(SELECT 1 FROM coupons WHERE code=NEW.coupon AND active=1 AND minimum<=NEW.subtotal AND MIN(amount,NEW.subtotal)=NEW.discount) THEN RAISE(ABORT,'coupon_changed') END;
 SELECT CASE WHEN (NEW.coupon IS NULL AND NEW.discount!=0) OR NEW.total!=NEW.subtotal+NEW.delivery-NEW.discount THEN RAISE(ABORT,'invalid_total') END;
END;
--> statement-breakpoint

