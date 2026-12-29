CREATE TABLE IF NOT EXISTS erp_contact_requests(
 reference text PRIMARY KEY, ticket text UNIQUE NOT NULL, email text NOT NULL, phone text,
 customer boolean NOT NULL, approved boolean, expires timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS erp_contact_requests_expiry ON erp_contact_requests(expires);
