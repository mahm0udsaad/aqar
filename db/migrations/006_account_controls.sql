-- Aqar account lifecycle, internal notifications and admin audit trail.
-- Idempotent and PostgreSQL 10 compatible.
BEGIN;

CREATE TABLE IF NOT EXISTS user_notifications (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES user_profiles (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('message', 'listing_approved', 'listing_rejected', 'listing_reported', 'account')),
  title_ar text NOT NULL,
  title_en text NOT NULL,
  body_ar text,
  body_en text,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS user_notifications_inbox_idx ON user_notifications (user_id, read_at, created_at DESC);

CREATE TABLE IF NOT EXISTS account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES user_profiles (id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'cancelled', 'completed')),
  reason text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  completed_by uuid REFERENCES user_profiles (id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS account_deletion_one_pending_idx
  ON account_deletion_requests (user_id) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id bigserial PRIMARY KEY,
  admin_id uuid REFERENCES user_profiles (id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_audit_log_created_idx ON admin_audit_log (created_at DESC);

COMMIT;
