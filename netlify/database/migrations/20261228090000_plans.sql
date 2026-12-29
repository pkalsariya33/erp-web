CREATE TABLE IF NOT EXISTS erp_plans (tier smallint PRIMARY KEY CHECK (tier BETWEEN 0 AND 2), monthly integer NOT NULL CHECK (monthly > 0), features text[] NOT NULL, revision integer NOT NULL);
