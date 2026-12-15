CREATE TABLE email_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,

    code_hash TEXT NOT NULL,

    attempts SMALLINT NOT NULL DEFAULT 0
        CHECK (attempts >= 0),

    expires_at TIMESTAMPTZ NOT NULL,

    verified_at TIMESTAMPTZ,
    invalidated_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (
        verified_at IS NULL OR invalidated_at IS NULL
    )
);

CREATE INDEX email_verifications_user_id_idx
    ON email_verifications(user_id);

CREATE INDEX email_verifications_expiry_idx
    ON email_verifications(expires_at);