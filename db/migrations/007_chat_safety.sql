-- Aqar chat safety: participant blocking and abuse reports.
BEGIN;

CREATE TABLE IF NOT EXISTS conversation_blocks (
  conversation_id uuid NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES user_profiles (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  message_id bigint REFERENCES messages (id) ON DELETE SET NULL,
  reporter_id uuid NOT NULL REFERENCES user_profiles (id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('spam', 'scam', 'harassment', 'other')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS message_reports_open_reporter_idx
  ON message_reports (conversation_id, reporter_id) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS message_reports_status_idx ON message_reports (status, created_at DESC);

COMMIT;
