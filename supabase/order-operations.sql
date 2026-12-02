-- Additive upgrade; apply after advanced-trade.sql.
BEGIN;
SET LOCAL search_path=swiftbasket,pg_catalog;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS trade_request_id text REFERENCES trade_requests(id);
CREATE UNIQUE INDEX IF NOT EXISTS orders_trade_request_unique ON orders(trade_request_id);
ALTER TABLE fulfilments ADD COLUMN IF NOT EXISTS carrier text NOT NULL DEFAULT '';
ALTER TABLE fulfilments ADD COLUMN IF NOT EXISTS tracking_reference text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS return_requests(
 id text PRIMARY KEY,order_item_id text NOT NULL UNIQUE REFERENCES order_items(id),order_id text NOT NULL REFERENCES orders(id),buyer_id text NOT NULL REFERENCES accounts(id),shop_id text NOT NULL REFERENCES shops(id),product_name text NOT NULL,quantity bigint NOT NULL CHECK(quantity>0),kind text NOT NULL CHECK(kind IN ('return','exchange','damaged','missing')),reason text NOT NULL,status text NOT NULL CHECK(status IN ('requested','approved','received','rejected','resolved')),note text NOT NULL DEFAULT '',version bigint NOT NULL DEFAULT 1,created_at text NOT NULL,updated_at text NOT NULL
);
CREATE INDEX IF NOT EXISTS return_requests_buyer_idx ON return_requests(buyer_id,created_at);
CREATE INDEX IF NOT EXISTS return_requests_shop_idx ON return_requests(shop_id,created_at);

ALTER TABLE return_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON return_requests FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION swiftbasket.item_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
DECLARE p products%ROWTYPE; s shops%ROWTYPE; order_row orders%ROWTYPE; r trade_requests%ROWTYPE;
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
 UPDATE products SET stock=stock-NEW.quantity,version=version+1 WHERE id=NEW.product_id;
 RETURN NEW;
END $$;



CREATE OR REPLACE FUNCTION swiftbasket.order_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
DECLARE item_total bigint;c coupons%ROWTYPE;r trade_requests%ROWTYPE;
BEGIN
 IF NEW.status='placed' AND OLD.status IS DISTINCT FROM NEW.status THEN
  SELECT SUM(unit_price*quantity) INTO item_total FROM order_items WHERE order_id=NEW.id;
  IF OLD.status!='draft' OR item_total IS NULL OR NEW.subtotal!=item_total THEN RAISE EXCEPTION 'invalid_order_subtotal' USING ERRCODE='23514'; END IF;
  IF NEW.trade_request_id IS NOT NULL THEN
   SELECT * INTO r FROM trade_requests WHERE id=NEW.trade_request_id FOR SHARE;
   IF NOT FOUND OR r.status!='accepted' OR r.buyer_id!=NEW.user_id OR r.pin!=NEW.pin OR r.expires_at IS NULL OR r.expires_at::timestamptz<=CURRENT_TIMESTAMP OR NEW.delivery!=r.freight OR NEW.subtotal!=r.quantity*r.unit_price OR NEW.coupon IS NOT NULL OR NEW.discount!=0 OR NEW.payment NOT IN ('cod','manual_upi') OR (SELECT COUNT(*) FROM order_items WHERE order_id=NEW.id)!=1 THEN RAISE EXCEPTION 'invalid_trade_order' USING ERRCODE='23514'; END IF;
  ELSIF NEW.delivery!=(CASE WHEN NEW.subtotal<49900 THEN 3500 ELSE 0 END) THEN RAISE EXCEPTION 'invalid_delivery' USING ERRCODE='23514'; END IF;
  IF NEW.coupon IS NOT NULL THEN
   SELECT * INTO c FROM coupons WHERE code=NEW.coupon FOR SHARE;
   IF NOT FOUND OR c.active!=1 OR c.minimum>NEW.subtotal OR LEAST(c.amount,NEW.subtotal)!=NEW.discount THEN RAISE EXCEPTION 'coupon_changed' USING ERRCODE='23514'; END IF;
  ELSIF NEW.discount!=0 THEN RAISE EXCEPTION 'invalid_discount' USING ERRCODE='23514'; END IF;
  IF NEW.total!=NEW.subtotal+NEW.delivery-NEW.discount THEN RAISE EXCEPTION 'invalid_total' USING ERRCODE='23514'; END IF;
 END IF;
 IF NEW.payment_status='verified' AND OLD.payment_status IS DISTINCT FROM NEW.payment_status AND NOT EXISTS(SELECT 1 FROM payment_claims pc WHERE pc.order_id=NEW.id AND pc.status='verified' AND pc.amount=NEW.total) THEN RAISE EXCEPTION 'unverified_payment' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;

COMMIT;
