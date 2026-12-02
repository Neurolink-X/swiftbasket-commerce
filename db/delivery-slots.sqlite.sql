CREATE TABLE IF NOT EXISTS delivery_slots(id text PRIMARY KEY,shop_id text NOT NULL REFERENCES shops(id),pin text NOT NULL,starts_at text NOT NULL,ends_at text NOT NULL,capacity integer NOT NULL CHECK(capacity BETWEEN 1 AND 1000),booked integer NOT NULL DEFAULT 0 CHECK(booked>=0 AND booked<=capacity),enabled integer NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),version integer NOT NULL DEFAULT 1,created_at text NOT NULL,CHECK(starts_at<ends_at),UNIQUE(shop_id,starts_at,ends_at));
CREATE INDEX IF NOT EXISTS delivery_slots_shop_time_idx ON delivery_slots(shop_id,starts_at);

ALTER TABLE fulfilments ADD COLUMN delivery_slot_id text REFERENCES delivery_slots(id);
ALTER TABLE fulfilments ADD COLUMN slot_starts_at text;
ALTER TABLE fulfilments ADD COLUMN slot_ends_at text;
CREATE INDEX IF NOT EXISTS fulfilments_delivery_slot_idx ON fulfilments(delivery_slot_id);
CREATE TRIGGER reserve_delivery_slot BEFORE INSERT ON fulfilments WHEN NEW.delivery_slot_id IS NOT NULL BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM delivery_slots d JOIN orders o ON o.id=NEW.order_id JOIN shops s ON s.id=d.shop_id WHERE d.id=NEW.delivery_slot_id AND d.shop_id=NEW.shop_id AND d.pin=o.pin AND d.pin=s.pin AND s.status='approved' AND s.sample=0 AND o.status='draft' AND o.payment!='sandbox' AND d.enabled=1 AND d.booked<d.capacity AND d.starts_at>o.created_at AND d.starts_at>strftime('%Y-%m-%dT%H:%M:%fZ','now') AND NEW.slot_starts_at=d.starts_at AND NEW.slot_ends_at=d.ends_at) THEN RAISE(ABORT,'delivery_slot_unavailable') END;
 UPDATE delivery_slots SET booked=booked+1,version=version+1 WHERE id=NEW.delivery_slot_id;
END;
CREATE TRIGGER immutable_delivery_slot BEFORE UPDATE ON fulfilments WHEN NEW.delivery_slot_id IS NOT OLD.delivery_slot_id OR NEW.slot_starts_at IS NOT OLD.slot_starts_at OR NEW.slot_ends_at IS NOT OLD.slot_ends_at BEGIN SELECT RAISE(ABORT,'immutable_delivery_slot'); END;
CREATE TRIGGER release_delivery_slot AFTER UPDATE OF status ON fulfilments WHEN NEW.status='cancelled' AND OLD.status!='cancelled' AND OLD.delivery_slot_id IS NOT NULL BEGIN UPDATE delivery_slots SET booked=booked-1,version=version+1 WHERE id=OLD.delivery_slot_id AND booked>0; END;
