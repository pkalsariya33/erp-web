ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS phone text;
CREATE UNIQUE INDEX IF NOT EXISTS erp_account_phone ON erp_accounts(phone) WHERE phone IS NOT NULL;
