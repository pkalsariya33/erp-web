ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS password_enabled boolean NOT NULL DEFAULT true;
CREATE TABLE IF NOT EXISTS erp_sms_limits(bucket text PRIMARY KEY,expires timestamptz NOT NULL,hits int NOT NULL);
