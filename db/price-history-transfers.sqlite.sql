CREATE TABLE IF NOT EXISTS product_price_history(product_id TEXT NOT NULL REFERENCES products(id),version BIGINT NOT NULL,price BIGINT NOT NULL CHECK(price>=0),observed_at TEXT NOT NULL,PRIMARY KEY(product_id,version));
CREATE INDEX IF NOT EXISTS price_history_date_idx ON product_price_history(product_id,observed_at DESC,version DESC);
CREATE TABLE IF NOT EXISTS seller_transfer_records(fulfilment_id TEXT PRIMARY KEY REFERENCES fulfilments(id),shop_id TEXT NOT NULL REFERENCES shops(id),gross_item_value BIGINT NOT NULL CHECK(gross_item_value>0),amount BIGINT NOT NULL CHECK(amount>0 AND amount<=gross_item_value),reference TEXT NOT NULL UNIQUE,note TEXT NOT NULL,recorded_by TEXT NOT NULL REFERENCES accounts(id),recorded_at TEXT NOT NULL,response_status TEXT NOT NULL DEFAULT 'pending' CHECK(response_status IN ('pending','acknowledged','disputed')),response_note TEXT NOT NULL DEFAULT '',responded_at TEXT);
CREATE INDEX IF NOT EXISTS seller_transfers_shop_idx ON seller_transfer_records(shop_id,recorded_at DESC);
INSERT OR IGNORE INTO product_price_history SELECT id,version,price,strftime('%Y-%m-%dT%H:%M:%fZ','now') FROM products WHERE sample=0 AND status='approved';
CREATE TRIGGER IF NOT EXISTS price_history_insert AFTER INSERT ON products WHEN NEW.sample=0 AND NEW.status='approved' BEGIN INSERT OR IGNORE INTO product_price_history VALUES(NEW.id,NEW.version,NEW.price,strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;
CREATE TRIGGER IF NOT EXISTS price_history_update AFTER UPDATE ON products WHEN NEW.sample=0 AND NEW.status='approved' AND (OLD.status!='approved' OR OLD.price!=NEW.price) BEGIN INSERT OR IGNORE INTO product_price_history VALUES(NEW.id,NEW.version,NEW.price,strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TABLE IF NOT EXISTS order_refund_records(order_id TEXT PRIMARY KEY REFERENCES orders(id),amount BIGINT NOT NULL CHECK(amount>0),reference TEXT NOT NULL UNIQUE,note TEXT NOT NULL,recorded_by TEXT NOT NULL REFERENCES accounts(id),recorded_at TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS shipment_refund_records(fulfilment_id text PRIMARY KEY REFERENCES fulfilments(id),order_id text NOT NULL REFERENCES orders(id),amount bigint NOT NULL CHECK(amount>=0),reference text NOT NULL UNIQUE,note text NOT NULL,recorded_by text NOT NULL REFERENCES accounts(id),recorded_at text NOT NULL);
CREATE INDEX IF NOT EXISTS shipment_refunds_order_idx ON shipment_refund_records(order_id);

CREATE TABLE IF NOT EXISTS refund_bank_references(reference text PRIMARY KEY);
INSERT OR IGNORE INTO refund_bank_references(reference) SELECT reference FROM order_refund_records UNION SELECT reference FROM shipment_refund_records;
CREATE TRIGGER refund_reference_full AFTER INSERT ON order_refund_records BEGIN INSERT INTO refund_bank_references VALUES(NEW.reference); END;
CREATE TRIGGER refund_reference_shipment AFTER INSERT ON shipment_refund_records BEGIN INSERT INTO refund_bank_references VALUES(NEW.reference); END;
