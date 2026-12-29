ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS erp_contact_checks (digest text PRIMARY KEY, expires timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS erp_contact_expiry ON erp_contact_checks(expires);
