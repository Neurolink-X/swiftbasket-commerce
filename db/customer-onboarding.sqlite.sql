ALTER TABLE accounts ADD COLUMN phone text NOT NULL DEFAULT '';
ALTER TABLE accounts ADD COLUMN registration_provider text NOT NULL DEFAULT 'unknown';
ALTER TABLE accounts ADD COLUMN last_sign_in_at text;
ALTER TABLE accounts ADD COLUMN email_verified_at text;
ALTER TABLE accounts ADD COLUMN onboarding_status text NOT NULL DEFAULT 'pending';
ALTER TABLE accounts ADD COLUMN ordering_restricted integer NOT NULL DEFAULT 0;
