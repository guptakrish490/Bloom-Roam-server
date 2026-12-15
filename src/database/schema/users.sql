CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    email VARCHAR(255) NOT NULL,
    username VARCHAR(50) NOT NULL,
    password_hash TEXT NOT NULL,

    email_verified_at TIMESTAMPTZ,

    account_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (account_status IN (
            'ACTIVE',
            'SUSPENDED',
            'DEACTIVATED'
        )),

    email_verification_attempts SMALLINT NOT NULL DEFAULT 0,
    email_verification_locked_until TIMESTAMPTZ,

    CONSTRAINT users_email_verification_attempts_check
        CHECK (email_verification_attempts >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX users_email_unique_idx
    ON users (LOWER(email));

CREATE UNIQUE INDEX users_username_unique_idx
    ON users (LOWER(username));