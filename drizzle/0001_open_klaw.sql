CREATE TABLE `payment_claims` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`user_id` text NOT NULL,
	`reference` text NOT NULL,
	`amount` integer NOT NULL,
	`status` text DEFAULT 'submitted' NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`reviewed_at` text,
	`reviewer_id` text,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reviewer_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_reference_idx` ON `payment_claims` (`reference`);--> statement-breakpoint
CREATE INDEX `payment_order_idx` ON `payment_claims` (`order_id`);--> statement-breakpoint
CREATE INDEX `payment_status_idx` ON `payment_claims` (`status`);--> statement-breakpoint
ALTER TABLE `orders` ADD `payment_status` text DEFAULT 'not_required' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `payment_due_at` text;--> statement-breakpoint
CREATE UNIQUE INDEX payment_one_pending_per_order ON payment_claims(order_id) WHERE status='submitted';
--> statement-breakpoint
CREATE TRIGGER payment_claim_guard BEFORE INSERT ON payment_claims BEGIN
 SELECT CASE WHEN length(NEW.reference)!=12 OR NEW.reference GLOB '*[^0-9]*' OR NEW.status!='submitted' THEN RAISE(ABORT,'invalid_payment_reference') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM orders o WHERE o.id=NEW.order_id AND o.user_id=NEW.user_id AND o.payment='manual_upi' AND o.payment_status IN ('pending','rejected') AND o.total=NEW.amount AND o.payment_due_at>NEW.created_at AND NOT EXISTS(SELECT 1 FROM fulfilments f WHERE f.order_id=o.id AND f.status='cancelled')) THEN RAISE(ABORT,'order_not_payable') END;
END;
--> statement-breakpoint
CREATE TRIGGER payment_review_guard BEFORE UPDATE OF status ON payment_claims WHEN NEW.status!=OLD.status BEGIN
 SELECT CASE WHEN OLD.status!='submitted' OR NEW.status NOT IN ('verified','rejected') OR NEW.reviewer_id IS NULL OR NEW.reviewed_at IS NULL THEN RAISE(ABORT,'invalid_payment_review') END;
END;
--> statement-breakpoint
CREATE TRIGGER payment_status_guard BEFORE UPDATE OF payment_status ON orders WHEN NEW.payment_status!=OLD.payment_status BEGIN
 SELECT CASE WHEN NEW.payment_status='verified' AND NOT EXISTS(SELECT 1 FROM payment_claims pc WHERE pc.order_id=NEW.id AND pc.status='verified' AND pc.amount=NEW.total) THEN RAISE(ABORT,'unverified_payment') END;
END;
--> statement-breakpoint
CREATE TRIGGER prepaid_fulfilment_guard BEFORE UPDATE OF status ON fulfilments WHEN NEW.status NOT IN ('cancelled','placed') BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM orders o WHERE o.id=NEW.order_id AND o.payment='manual_upi' AND o.payment_status!='verified') THEN RAISE(ABORT,'verify_payment_before_fulfilment') END;
END;
--> statement-breakpoint
CREATE TRIGGER payment_cancel_refund AFTER UPDATE OF status ON fulfilments WHEN OLD.status!='cancelled' AND NEW.status='cancelled' BEGIN
 UPDATE orders SET payment_status='refund_required' WHERE id=NEW.order_id AND payment='manual_upi' AND payment_status='verified';
 UPDATE orders SET payment_status='cancelled' WHERE id=NEW.order_id AND payment='manual_upi' AND payment_status IN ('pending','rejected');
END;
