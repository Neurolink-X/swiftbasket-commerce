BEGIN;
SET LOCAL search_path=swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS delivery_slots(id text PRIMARY KEY,shop_id text NOT NULL REFERENCES shops(id),pin text NOT NULL,starts_at text NOT NULL,ends_at text NOT NULL,capacity bigint NOT NULL CHECK(capacity BETWEEN 1 AND 1000),booked bigint NOT NULL DEFAULT 0 CHECK(booked>=0 AND booked<=capacity),enabled integer NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),version bigint NOT NULL DEFAULT 1,created_at text NOT NULL,CHECK(starts_at<ends_at),UNIQUE(shop_id,starts_at,ends_at));
CREATE INDEX IF NOT EXISTS delivery_slots_shop_time_idx ON delivery_slots(shop_id,starts_at);

ALTER TABLE delivery_slots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON delivery_slots FROM PUBLIC,anon,authenticated;
ALTER TABLE fulfilments ADD COLUMN IF NOT EXISTS delivery_slot_id text REFERENCES delivery_slots(id);
ALTER TABLE fulfilments ADD COLUMN IF NOT EXISTS slot_starts_at text;
ALTER TABLE fulfilments ADD COLUMN IF NOT EXISTS slot_ends_at text;
CREATE INDEX IF NOT EXISTS fulfilments_delivery_slot_idx ON fulfilments(delivery_slot_id);
CREATE OR REPLACE FUNCTION swiftbasket.reserve_delivery_slot() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
BEGIN
 IF NEW.delivery_slot_id IS NULL THEN RETURN NEW; END IF;
 IF NOT EXISTS(SELECT 1 FROM orders o WHERE o.id=NEW.order_id AND o.status='draft' AND o.payment!='sandbox') THEN RAISE EXCEPTION 'invalid_delivery_slot_order' USING ERRCODE='23514'; END IF;
 UPDATE delivery_slots d SET booked=d.booked+1,version=d.version+1 FROM orders o,shops s WHERE d.id=NEW.delivery_slot_id AND d.shop_id=NEW.shop_id AND s.id=d.shop_id AND s.status='approved' AND s.sample=0 AND d.pin=s.pin AND d.pin=o.pin AND o.id=NEW.order_id AND d.enabled=1 AND d.booked<d.capacity AND d.starts_at>o.created_at AND d.starts_at::timestamptz>now() RETURNING d.starts_at,d.ends_at INTO NEW.slot_starts_at,NEW.slot_ends_at;
 IF NOT FOUND THEN RAISE EXCEPTION 'delivery_slot_unavailable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS reserve_delivery_slot ON fulfilments;
CREATE TRIGGER reserve_delivery_slot BEFORE INSERT ON fulfilments FOR EACH ROW EXECUTE FUNCTION swiftbasket.reserve_delivery_slot();
CREATE OR REPLACE FUNCTION swiftbasket.release_delivery_slot() RETURNS trigger LANGUAGE plpgsql SET search_path=swiftbasket,pg_catalog AS $$
BEGIN
 IF NEW.delivery_slot_id IS DISTINCT FROM OLD.delivery_slot_id OR NEW.slot_starts_at IS DISTINCT FROM OLD.slot_starts_at OR NEW.slot_ends_at IS DISTINCT FROM OLD.slot_ends_at THEN RAISE EXCEPTION 'immutable_delivery_slot' USING ERRCODE='23514'; END IF;
 IF NEW.status='cancelled' AND OLD.status!='cancelled' AND OLD.delivery_slot_id IS NOT NULL THEN UPDATE delivery_slots SET booked=booked-1,version=version+1 WHERE id=OLD.delivery_slot_id AND booked>0; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS release_delivery_slot ON fulfilments;
CREATE TRIGGER release_delivery_slot AFTER UPDATE ON fulfilments FOR EACH ROW EXECUTE FUNCTION swiftbasket.release_delivery_slot();
REVOKE ALL ON FUNCTION swiftbasket.reserve_delivery_slot(),swiftbasket.release_delivery_slot() FROM PUBLIC,anon,authenticated;
COMMIT;
