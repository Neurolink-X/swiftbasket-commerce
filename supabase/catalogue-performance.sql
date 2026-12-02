-- Workload-targeted indexes; all additive, repeatable and private.
CREATE INDEX IF NOT EXISTS products_real_category_price_idx ON swiftbasket.products(category,price,id) WHERE status='approved' AND sample=0;
CREATE INDEX IF NOT EXISTS products_active_category_price_idx ON swiftbasket.products(category,price,id) WHERE status='approved';
CREATE INDEX IF NOT EXISTS products_merchant_status_idx ON swiftbasket.products(shop_id,status,created_at,id);
CREATE INDEX IF NOT EXISTS shops_approved_pin_idx ON swiftbasket.shops(pin,id) WHERE status='approved';
CREATE INDEX IF NOT EXISTS fulfilments_shop_status_date_idx ON swiftbasket.fulfilments(shop_id,status,updated_at,id);
CREATE INDEX IF NOT EXISTS reviews_product_date_idx ON swiftbasket.reviews(product_id,created_at,id);
CREATE INDEX IF NOT EXISTS orders_status_date_idx ON swiftbasket.orders(status,created_at,id);
CREATE INDEX IF NOT EXISTS product_requests_buyer_updated_idx ON swiftbasket.product_requests(buyer_id,updated_at,id);
