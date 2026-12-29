ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS plan_tier smallint CHECK(plan_tier BETWEEN 0 AND 2);
CREATE TABLE IF NOT EXISTS erp_deleted_counts(tier smallint PRIMARY KEY, total integer NOT NULL);
