-- Aqar production hardening: rate limits, trustworthy analytics and support inbox.
-- Idempotent and PostgreSQL 10 compatible.
BEGIN;

CREATE TABLE IF NOT EXISTS request_rate_limits (
  scope text NOT NULL,
  key_hash text NOT NULL,
  window_key bigint NOT NULL,
  hits integer NOT NULL DEFAULT 1 CHECK (hits > 0),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (scope, key_hash, window_key)
);
CREATE INDEX IF NOT EXISTS request_rate_limits_expiry_idx ON request_rate_limits (expires_at);

CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  email varchar(254) NOT NULL,
  phone varchar(30),
  subject text NOT NULL CHECK (subject IN ('general', 'buying', 'selling', 'renting', 'support')),
  message text NOT NULL CHECK (char_length(message) BETWEEN 10 AND 3000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'resolved', 'spam')),
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS contact_messages_status_idx ON contact_messages (status, created_at DESC);

ALTER TABLE listing_events ADD COLUMN IF NOT EXISTS visitor_hash text;
ALTER TABLE listing_events ADD COLUMN IF NOT EXISTS event_day date NOT NULL DEFAULT current_date;
CREATE UNIQUE INDEX IF NOT EXISTS listing_events_unique_visitor_day_idx
  ON listing_events (property_id, kind, visitor_hash, event_day)
  WHERE visitor_hash IS NOT NULL;

COMMIT;
