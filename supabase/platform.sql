-- Apply only to the isolated SwiftBasket project. No catalogue or order data is removed.
CREATE TABLE swiftbasket.platform_settings (
 id text PRIMARY KEY CHECK (id='storefront'),
 value text NOT NULL,
 version bigint NOT NULL CHECK (version>=1)
);
ALTER TABLE swiftbasket.platform_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON swiftbasket.platform_settings FROM PUBLIC,anon,authenticated;
