CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `addresses` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`label` text NOT NULL,
	`recipient` text NOT NULL,
	`address` text NOT NULL,
	`pin` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `addresses_user_idx` ON `addresses` (`user_id`);--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`actor_id` text NOT NULL,
	`action` text NOT NULL,
	`entity_id` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `carts` (
	`user_id` text NOT NULL,
	`product_id` text NOT NULL,
	`quantity` integer NOT NULL,
	PRIMARY KEY(`user_id`, `product_id`),
	FOREIGN KEY (`user_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `coupons` (
	`code` text PRIMARY KEY NOT NULL,
	`amount` integer NOT NULL,
	`minimum` integer NOT NULL,
	`active` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fulfilments` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`shop_id` text NOT NULL,
	`status` text DEFAULT 'placed' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `fulfilment_shop_idx` ON `fulfilments` (`shop_id`);--> statement-breakpoint
CREATE INDEX `fulfilment_order_idx` ON `fulfilments` (`order_id`);--> statement-breakpoint
CREATE TABLE `order_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` text NOT NULL,
	`fulfilment_id` text,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`fulfilment_id`) REFERENCES `fulfilments`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `events_order_idx` ON `order_events` (`order_id`);--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`fulfilment_id` text NOT NULL,
	`product_id` text NOT NULL,
	`name` text NOT NULL,
	`unit_price` integer NOT NULL,
	`quantity` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`fulfilment_id`) REFERENCES `fulfilments`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `items_order_idx` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE INDEX `items_fulfilment_idx` ON `order_items` (`fulfilment_id`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`request_hash` text NOT NULL,
	`recipient` text NOT NULL,
	`address` text NOT NULL,
	`pin` text NOT NULL,
	`subtotal` integer NOT NULL,
	`delivery` integer NOT NULL,
	`discount` integer DEFAULT 0 NOT NULL,
	`coupon` text,
	`total` integer NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`payment` text DEFAULT 'sandbox' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`coupon`) REFERENCES `coupons`(`code`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_idempotency_idx` ON `orders` (`user_id`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `orders_user_date_idx` ON `orders` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`description` text NOT NULL,
	`size` text NOT NULL,
	`price` integer NOT NULL,
	`mrp` integer NOT NULL,
	`stock` integer DEFAULT 0 NOT NULL,
	`image` text NOT NULL,
	`mode` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`sample` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `products_shop_idx` ON `products` (`shop_id`);--> statement-breakpoint
CREATE INDEX `products_status_category_idx` ON `products` (`status`,`category`);--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`product_id` text NOT NULL,
	`rating` integer NOT NULL,
	`body` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `review_user_product_idx` ON `reviews` (`user_id`,`product_id`);--> statement-breakpoint
CREATE INDEX `reviews_product_idx` ON `reviews` (`product_id`);--> statement-breakpoint
CREATE TABLE `shops` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`city` text NOT NULL,
	`pin` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`sample` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `shop_owner_idx` ON `shops` (`owner_id`);--> statement-breakpoint
CREATE INDEX `shops_status_idx` ON `shops` (`status`);--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`reply` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `tickets_user_idx` ON `tickets` (`user_id`);--> statement-breakpoint
CREATE TABLE `wishlists` (
	`user_id` text NOT NULL,
	`product_id` text NOT NULL,
	PRIMARY KEY(`user_id`, `product_id`),
	FOREIGN KEY (`user_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TRIGGER product_insert_guard BEFORE INSERT ON products BEGIN
 SELECT CASE WHEN NEW.price < 100 OR NEW.mrp < NEW.price OR NEW.stock < 0 OR NEW.mode NOT IN ('quick','shop') OR NEW.status NOT IN ('pending','approved','rejected','archived') THEN RAISE(ABORT,'invalid_product') END;
END;
--> statement-breakpoint
CREATE TRIGGER product_update_guard BEFORE UPDATE ON products BEGIN
 SELECT CASE WHEN NEW.price < 100 OR NEW.mrp < NEW.price OR NEW.stock < 0 OR NEW.mode NOT IN ('quick','shop') OR NEW.status NOT IN ('pending','approved','rejected','archived') THEN RAISE(ABORT,'invalid_product') END;
END;
--> statement-breakpoint
CREATE TRIGGER cart_insert_guard BEFORE INSERT ON carts BEGIN
 SELECT CASE WHEN NEW.quantity < 1 OR NEW.quantity > 20 OR typeof(NEW.quantity) != 'integer' THEN RAISE(ABORT,'invalid_quantity') END;
END;
--> statement-breakpoint
CREATE TRIGGER cart_update_guard BEFORE UPDATE ON carts BEGIN
 SELECT CASE WHEN NEW.quantity < 1 OR NEW.quantity > 20 OR typeof(NEW.quantity) != 'integer' THEN RAISE(ABORT,'invalid_quantity') END;
END;
--> statement-breakpoint
CREATE TRIGGER order_item_guard BEFORE INSERT ON order_items BEGIN
 SELECT CASE WHEN NEW.quantity < 1 OR NEW.quantity > 20 OR typeof(NEW.quantity) != 'integer' THEN RAISE(ABORT,'invalid_quantity') END;
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM products p JOIN shops s ON s.id=p.shop_id JOIN fulfilments f ON f.id=NEW.fulfilment_id JOIN orders o ON o.id=NEW.order_id
  WHERE p.id=NEW.product_id AND p.status='approved' AND s.status='approved' AND p.stock>=NEW.quantity AND p.price=NEW.unit_price
   AND f.shop_id=p.shop_id AND f.order_id=o.id AND o.status='draft' AND f.status='placed' AND (p.mode!='quick' OR s.pin=o.pin)
 ) THEN RAISE(ABORT,'stock_price_or_availability_changed') END;
END;
--> statement-breakpoint
CREATE TRIGGER order_item_reserve AFTER INSERT ON order_items BEGIN
 UPDATE products SET stock=stock-NEW.quantity,version=version+1 WHERE id=NEW.product_id;
END;
--> statement-breakpoint
CREATE TRIGGER order_place_guard BEFORE UPDATE OF status ON orders WHEN NEW.status='placed' BEGIN
 SELECT CASE WHEN OLD.status!='draft' OR NOT EXISTS(SELECT 1 FROM order_items WHERE order_id=NEW.id) THEN RAISE(ABORT,'invalid_order_state') END;
 SELECT CASE WHEN NEW.subtotal!=(SELECT SUM(quantity*unit_price) FROM order_items WHERE order_id=NEW.id) THEN RAISE(ABORT,'invalid_subtotal') END;
 SELECT CASE WHEN NEW.delivery!=(CASE WHEN NEW.subtotal<49900 THEN 3500 ELSE 0 END) THEN RAISE(ABORT,'invalid_delivery') END;
 SELECT CASE WHEN NEW.coupon IS NOT NULL AND NOT EXISTS(SELECT 1 FROM coupons WHERE code=NEW.coupon AND active=1 AND minimum<=NEW.subtotal AND MIN(amount,NEW.subtotal)=NEW.discount) THEN RAISE(ABORT,'coupon_changed') END;
 SELECT CASE WHEN (NEW.coupon IS NULL AND NEW.discount!=0) OR NEW.total!=NEW.subtotal+NEW.delivery-NEW.discount THEN RAISE(ABORT,'invalid_total') END;
END;
--> statement-breakpoint
CREATE TRIGGER order_placed_event AFTER UPDATE OF status ON orders WHEN OLD.status='draft' AND NEW.status='placed' BEGIN
 INSERT INTO order_events(order_id,fulfilment_id,status,created_at) VALUES(NEW.id,NULL,'placed',NEW.created_at);
END;
--> statement-breakpoint
CREATE TRIGGER fulfilment_transition BEFORE UPDATE OF status ON fulfilments WHEN OLD.status!=NEW.status BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM orders WHERE id=NEW.order_id AND status='placed') THEN RAISE(ABORT,'order_not_placed') END;
 SELECT CASE WHEN NOT (
 (OLD.status='placed' AND NEW.status IN ('accepted','cancelled')) OR
 (OLD.status='accepted' AND NEW.status IN ('packing','cancelled')) OR
 (OLD.status='packing' AND NEW.status IN ('shipped','cancelled')) OR
 (OLD.status='shipped' AND NEW.status='delivered')
 ) THEN RAISE(ABORT,'invalid_fulfilment_transition') END;
END;
--> statement-breakpoint
CREATE TRIGGER fulfilment_event AFTER UPDATE OF status ON fulfilments WHEN OLD.status!=NEW.status BEGIN
 INSERT INTO order_events(order_id,fulfilment_id,status,created_at) VALUES(NEW.order_id,NEW.id,NEW.status,NEW.updated_at);
END;
--> statement-breakpoint
CREATE TRIGGER fulfilment_restock AFTER UPDATE OF status ON fulfilments WHEN OLD.status!='cancelled' AND NEW.status='cancelled' BEGIN
 UPDATE products SET stock=stock+COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.product_id=products.id AND oi.fulfilment_id=NEW.id),0),version=version+1 WHERE id IN (SELECT product_id FROM order_items WHERE fulfilment_id=NEW.id);
END;
