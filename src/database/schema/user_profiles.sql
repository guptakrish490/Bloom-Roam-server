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