CREATE TABLE IF NOT EXISTS erp_sms_activity(phone text PRIMARY KEY,requested_at timestamptz NOT NULL,verified_at timestamptz);
