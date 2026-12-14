CREATE TABLE email_verifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    code_hash VARCHAR(64) NOT NULL,

    attempts INT NOT NULL DEFAULT 0
        CHECK (attempts >= 0),

    expires_at TIMESTAMPTZ NOT NULL,

    verified_at TIMESTAMPTZ,
    invalidated_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (
        verified_at IS NULL OR invalidated_at IS NULL
    )
);

CREATE INDEX idx_email_verifications_user_id
ON email_verifications(user_id);

CREATE UNIQUE INDEX idx_email_verifications_one_active
ON email_verifications(user_id)
WHERE verified_at IS NULL
  AND invalidated_at IS NULL;