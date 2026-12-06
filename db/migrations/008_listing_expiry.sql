-- Aqar listing freshness. Existing legacy listings remain unexpired; newly approved user listings get 90 days.
BEGIN;

ALTER TABLE properties ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS renewed_at timestamptz;
CREATE INDEX IF NOT EXISTS properties_public_expiry_idx ON properties (status, moderation_status, expires_at);

COMMIT;
