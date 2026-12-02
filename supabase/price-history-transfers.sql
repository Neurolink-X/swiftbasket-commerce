SET search_path TO swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS product_price_history(product_id TEXT NOT NULL REFERENCES products(id),version BIGINT NOT NULL,price BIGINT NOT NULL CHECK(price>=0),observed_at TEXT NOT NULL,PRIMARY KEY(product_id,version));
CREATE INDEX IF NOT EXISTS price_history_date_idx ON product_price_history(product_id,observed_at DESC,version DESC);
CREATE TABLE IF NOT EXISTS seller_transfer_records(fulfilment_id TEXT PRIMARY KEY REFERENCES fulfilments(id),shop_id TEXT NOT NULL REFERENCES shops(id),gross_item_value BIGINT NOT NULL CHECK(gross_item_value>0),amount BIGINT NOT NULL CHECK(amount>0 AND amount<=gross_item_value),reference TEXT NOT NULL UNIQUE,note TEXT NOT NULL,recorded_by TEXT NOT NULL REFERENCES accounts(id),recorded_at TEXT NOT NULL,response_status TEXT NOT NULL DEFAULT 'pending' CHECK(response_status IN ('pending','acknowledged','disputed')),response_note TEXT NOT NULL DEFAULT '',responded_at TEXT);
CREATE INDEX IF NOT EXISTS seller_transfers_shop_idx ON seller_transfer_records(shop_id,recorded_at DESC);

ALTER TABLE product_price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_transfer_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON product_price_history,seller_transfer_records FROM PUBLIC,anon,authenticated;
INSERT INTO product_price_history SELECT id,version,price,to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') FROM products WHERE sample=0 AND status='approved' ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION swiftbasket.capture_published_price() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
BEGIN
 IF NEW.sample!=0 OR NEW.status!='approved' THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' THEN
  IF OLD.status='approved' AND OLD.price=NEW.price THEN RETURN NEW; END IF;
 END IF;
 INSERT INTO product_price_history VALUES(NEW.id,NEW.version,NEW.price,to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS capture_published_price_trigger ON products;
CREATE TRIGGER capture_published_price_trigger AFTER INSERT OR UPDATE OF status,price ON products FOR EACH ROW EXECUTE FUNCTION swiftbasket.capture_published_price();
REVOKE EXECUTE ON FUNCTION swiftbasket.capture_published_price() FROM PUBLIC,anon,authenticated;
CREATE TABLE IF NOT EXISTS order_refund_records(order_id TEXT PRIMARY KEY REFERENCES orders(id),amount BIGINT NOT NULL CHECK(amount>0),reference TEXT NOT NULL UNIQUE,note TEXT NOT NULL,recorded_by TEXT NOT NULL REFERENCES accounts(id),recorded_at TEXT NOT NULL);
ALTER TABLE order_refund_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON order_refund_records FROM PUBLIC,anon,authenticated;
CREATE TABLE IF NOT EXISTS shipment_refund_records(fulfilment_id text PRIMARY KEY REFERENCES fulfilments(id),order_id text NOT NULL REFERENCES orders(id),amount bigint NOT NULL CHECK(amount>=0),reference text NOT NULL UNIQUE,note text NOT NULL,recorded_by text NOT NULL REFERENCES accounts(id),recorded_at text NOT NULL);
CREATE INDEX IF NOT EXISTS shipment_refunds_order_idx ON shipment_refund_records(order_id);
ALTER TABLE shipment_refund_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON shipment_refund_records FROM PUBLIC,anon,authenticated;
CREATE TABLE IF NOT EXISTS refund_bank_references(reference text PRIMARY KEY);
INSERT INTO refund_bank_references(reference) SELECT reference FROM order_refund_records UNION SELECT reference FROM shipment_refund_records ON CONFLICT DO NOTHING;
ALTER TABLE refund_bank_references ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON refund_bank_references FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION swiftbasket.reserve_refund_reference() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$ BEGIN INSERT INTO refund_bank_references VALUES(NEW.reference); RETURN NEW; END $$;
DROP TRIGGER IF EXISTS refund_reference_unique ON order_refund_records;
CREATE TRIGGER refund_reference_unique AFTER INSERT ON order_refund_records FOR EACH ROW EXECUTE FUNCTION swiftbasket.reserve_refund_reference();
DROP TRIGGER IF EXISTS refund_reference_unique ON shipment_refund_records;
CREATE TRIGGER refund_reference_unique AFTER INSERT ON shipment_refund_records FOR EACH ROW EXECUTE FUNCTION swiftbasket.reserve_refund_reference();
REVOKE ALL ON FUNCTION swiftbasket.reserve_refund_reference() FROM PUBLIC,anon,authenticated;
RESET search_path;
