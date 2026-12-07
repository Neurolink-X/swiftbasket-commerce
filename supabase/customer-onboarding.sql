-- Additive migration; existing accounts and addresses are preserved.
ALTER TABLE swiftbasket.accounts ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE swiftbasket.accounts ADD COLUMN IF NOT EXISTS registration_provider text NOT NULL DEFAULT 'unknown';
ALTER TABLE swiftbasket.accounts ADD COLUMN IF NOT EXISTS last_sign_in_at text;
ALTER TABLE swiftbasket.accounts ADD COLUMN IF NOT EXISTS email_verified_at text;
ALTER TABLE swiftbasket.accounts ADD COLUMN IF NOT EXISTS onboarding_status text NOT NULL DEFAULT 'pending';
ALTER TABLE swiftbasket.accounts ADD COLUMN IF NOT EXISTS ordering_restricted integer NOT NULL DEFAULT 0;
