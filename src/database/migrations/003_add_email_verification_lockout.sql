ALTER TABLE users
ADD COLUMN email_verification_attempts SMALLINT NOT NULL DEFAULT 0,
ADD COLUMN email_verification_locked_until TIMESTAMPTZ;

ALTER TABLE users
ADD CONSTRAINT users_email_verification_attempts_check
CHECK (email_verification_attempts >= 0);