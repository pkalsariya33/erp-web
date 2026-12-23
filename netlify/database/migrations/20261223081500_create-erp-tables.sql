-- Same tables that src/app/api/auth/route.ts and src/lib/sync/server.ts create
-- on a self-managed PostgreSQL (DATABASE_URL). Keep them in step.
CREATE TABLE erp_accounts (
  id uuid PRIMARY KEY,
  login text UNIQUE NOT NULL,
  name text NOT NULL,
  role text NOT NULL,
  salt text NOT NULL,
  verifier text NOT NULL
);
CREATE UNIQUE INDEX erp_single_admin ON erp_accounts (role) WHERE role = 'admin';

CREATE TABLE erp_sessions (
  id uuid PRIMARY KEY,
  account uuid NOT NULL REFERENCES erp_accounts,
  digest text UNIQUE NOT NULL,
  started timestamptz DEFAULT now(),
  ended timestamptz DEFAULT now() + interval '8 hours',
  reason text DEFAULT 'expired'
);
CREATE INDEX erp_session_account ON erp_sessions (account);

CREATE TABLE khata_book (
  singleton boolean PRIMARY KEY CHECK (singleton),
  id uuid NOT NULL
);
INSERT INTO khata_book VALUES (true, gen_random_uuid());

CREATE TABLE khata_records (
  store text NOT NULL,
  id text NOT NULL,
  revision serial UNIQUE NOT NULL,
  value jsonb,
  PRIMARY KEY (store, id)
);
CREATE UNIQUE INDEX khata_ref ON khata_records
  ((value->>'yearId'), (value->>'type'), (value->>'ref'))
  WHERE store = 'cashBookTransactions' AND value->>'ref' <> '';
