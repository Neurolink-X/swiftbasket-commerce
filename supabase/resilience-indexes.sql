-- Additive indexes for the existing private schema; no rows or old indexes removed.
BEGIN;
CREATE INDEX IF NOT EXISTS carts_product_fk_idx ON swiftbasket.carts(product_id);
CREATE INDEX IF NOT EXISTS events_fulfilment_fk_idx ON swiftbasket.order_events(fulfilment_id);
CREATE INDEX IF NOT EXISTS items_product_fk_idx ON swiftbasket.order_items(product_id);
CREATE INDEX IF NOT EXISTS orders_coupon_fk_idx ON swiftbasket.orders(coupon);
CREATE INDEX IF NOT EXISTS claims_reviewer_fk_idx ON swiftbasket.payment_claims(reviewer_id);
CREATE INDEX IF NOT EXISTS claims_user_fk_idx ON swiftbasket.payment_claims(user_id);
CREATE INDEX IF NOT EXISTS returns_order_fk_idx ON swiftbasket.return_requests(order_id);
CREATE INDEX IF NOT EXISTS trade_product_fk_idx ON swiftbasket.trade_requests(product_id);
CREATE INDEX IF NOT EXISTS wishlist_product_fk_idx ON swiftbasket.wishlists(product_id);
CREATE INDEX IF NOT EXISTS orders_upi_expiry_idx ON swiftbasket.orders(payment_due_at) WHERE payment='manual_upi' AND payment_status IN ('pending','rejected');
CREATE INDEX IF NOT EXISTS products_active_category_mode_idx ON swiftbasket.products(category,mode,created_at,id) WHERE status='approved';
CREATE INDEX IF NOT EXISTS fulfilments_pending_action_idx ON swiftbasket.fulfilments(updated_at) WHERE status='placed';
COMMIT;
