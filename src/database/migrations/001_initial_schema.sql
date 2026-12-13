BEGIN;

-- 1. Users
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

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX users_email_unique_idx
    ON users (LOWER(email));

CREATE UNIQUE INDEX users_username_unique_idx
    ON users (LOWER(username));


-- 2. Roles
CREATE TABLE roles (
    id SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE
);

INSERT INTO roles (name)
VALUES
    ('USER'),
    ('MODERATOR'),
    ('ADMIN');


-- 3. User roles
CREATE TABLE user_roles (
    user_id UUID NOT NULL,
    role_id SMALLINT NOT NULL,

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, role_id),

    CONSTRAINT fk_user_roles_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_roles_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE RESTRICT
);


-- 4. Email verification challenges
CREATE TABLE email_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,
    email VARCHAR(255) NOT NULL,

    code_hash TEXT NOT NULL,

    expires_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ,

    attempts SMALLINT NOT NULL DEFAULT 0
        CHECK (attempts >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_email_verifications_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE INDEX email_verifications_user_id_idx
    ON email_verifications(user_id);

CREATE INDEX email_verifications_expiry_idx
    ON email_verifications(expires_at);


-- 5. Membership verification requests
CREATE TABLE user_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,

    status VARCHAR(25) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN (
            'PENDING',
            'APPROVED',
            'REJECTED',
            'NEEDS_MORE_INFO'
        )),

    reviewed_by UUID,
    reviewed_at TIMESTAMPTZ,
    review_note TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_user_verifications_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_verifications_reviewer
        FOREIGN KEY (reviewed_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT user_verifications_review_check
        CHECK (
            (
                status = 'PENDING'
                AND reviewed_by IS NULL
                AND reviewed_at IS NULL
            )
            OR
            (
                status <> 'PENDING'
                AND reviewed_by IS NOT NULL
                AND reviewed_at IS NOT NULL
            )
        )
);

CREATE INDEX user_verifications_user_id_idx
    ON user_verifications(user_id);

CREATE INDEX user_verifications_status_idx
    ON user_verifications(status);

CREATE UNIQUE INDEX user_verifications_one_pending_idx
    ON user_verifications(user_id)
    WHERE status = 'PENDING';


-- 6. User profiles
CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY,

    full_name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,

    bio VARCHAR(300),
    profile_photo_url TEXT,

    city VARCHAR(100),
    country VARCHAR(100),

    profile_visibility VARCHAR(20) NOT NULL DEFAULT 'MEMBERS_ONLY'
        CHECK (profile_visibility IN (
            'MEMBERS_ONLY',
            'PRIVATE'
        )),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_user_profiles_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT user_profiles_dob_check
        CHECK (date_of_birth <= CURRENT_DATE)
);

COMMIT;