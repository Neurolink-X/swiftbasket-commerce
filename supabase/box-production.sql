-- Additive, isolated SwiftBasket migration. Run after order-operations.sql.
BEGIN;
SET LOCAL search_path=swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS box_production(request_id text PRIMARY KEY REFERENCES trade_requests(id),stage text NOT NULL CHECK(stage IN ('scheduled','material_prepared','printing_cutting','assembly','quality_check','ready_for_dispatch')),version bigint NOT NULL DEFAULT 1,note text NOT NULL,updated_at text NOT NULL);
CREATE TABLE IF NOT EXISTS box_production_events(id text PRIMARY KEY,request_id text NOT NULL REFERENCES trade_requests(id),stage text NOT NULL,note text NOT NULL,created_at text NOT NULL,version bigint NOT NULL,UNIQUE(request_id,version));
ALTER TABLE box_production ENABLE ROW LEVEL SECURITY;
ALTER TABLE box_production_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON box_production,box_production_events FROM PUBLIC,anon,authenticated;
COMMIT;
