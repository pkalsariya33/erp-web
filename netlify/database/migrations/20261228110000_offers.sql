ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS managed_plan boolean NOT NULL DEFAULT false;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS trial_until timestamptz;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS paid_until timestamptz;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS requested_tier smallint CHECK (requested_tier BETWEEN 0 AND 2);
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS requested_price integer;
CREATE TABLE IF NOT EXISTS erp_offers(id integer PRIMARY KEY CHECK(id=1),days integer NOT NULL DEFAULT 7 CHECK(days BETWEEN 0 AND 365),removed integer[] NOT NULL DEFAULT '{}');
INSERT INTO erp_offers(id) VALUES(1) ON CONFLICT DO NOTHING;
