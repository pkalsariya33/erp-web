ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE erp_accounts ALTER COLUMN created_at SET DEFAULT now();
