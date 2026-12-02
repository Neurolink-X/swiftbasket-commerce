SET search_path TO swiftbasket,pg_catalog;
CREATE TABLE IF NOT EXISTS seller_onboarding (
 shop_id TEXT PRIMARY KEY REFERENCES shops(id), legal_name TEXT NOT NULL, business_address TEXT NOT NULL, state TEXT NOT NULL,
 tax_type TEXT NOT NULL CHECK(tax_type IN ('gst','non_gst')), gstin TEXT NOT NULL DEFAULT '', enrolment TEXT NOT NULL DEFAULT '',
 pan_mask TEXT NOT NULL, encrypted_document TEXT NOT NULL, document_mime TEXT NOT NULL,
 terms_version TEXT NOT NULL, accepted_at TEXT NOT NULL, kyc_status TEXT NOT NULL DEFAULT 'pending' CHECK(kyc_status IN ('pending','verified','rejected')),
 fee_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(fee_status IN ('unpaid','submitted','verified','rejected')), fee_reference TEXT UNIQUE,
 fee_amount BIGINT NOT NULL DEFAULT 9900 CHECK(fee_amount=9900), note TEXT NOT NULL DEFAULT '', version BIGINT NOT NULL DEFAULT 1,
 updated_at TEXT NOT NULL
);
ALTER TABLE seller_onboarding ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON seller_onboarding FROM PUBLIC,anon,authenticated;
RESET search_path;
