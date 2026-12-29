ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'gu' CHECK (language IN ('gu','hi','en'));
