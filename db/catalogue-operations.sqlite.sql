ALTER TABLE products ADD COLUMN gallery text NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN hsn text NOT NULL DEFAULT '';
ALTER TABLE fulfilments ADD COLUMN customer_received_at text;
