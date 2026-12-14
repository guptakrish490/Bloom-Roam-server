BEGIN;

ALTER TABLE email_verifications
ADD COLUMN invalidated_at TIMESTAMPTZ;

CREATE UNIQUE INDEX idx_email_verifications_one_active
ON email_verifications(user_id)
WHERE verified_at IS NULL
  AND invalidated_at IS NULL;

COMMIT;