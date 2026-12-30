ALTER TABLE erp_accounts ALTER COLUMN language SET DEFAULT 'en';
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS dark_mode boolean NOT NULL DEFAULT false;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS font text NOT NULL DEFAULT 'inter' CHECK (font IN ('inter','system','arial','georgia'));
