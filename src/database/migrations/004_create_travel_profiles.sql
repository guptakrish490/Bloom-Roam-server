BEGIN;

CREATE TABLE IF NOT EXISTS travel_profiles (
    user_id UUID PRIMARY KEY,

    travel_style TEXT[] NOT NULL DEFAULT '{}',
    interests TEXT[] NOT NULL DEFAULT '{}',
    preferred_trip_types TEXT[] NOT NULL DEFAULT '{}',

    preferred_budget TEXT NOT NULL
        CHECK (preferred_budget IN ('low', 'moderate', 'luxury')),

    preferred_destinations TEXT[] NOT NULL DEFAULT '{}',

    preferred_pace TEXT NOT NULL
        CHECK (preferred_pace IN ('relaxed', 'balanced', 'fast_paced')),

    travel_bio TEXT
        CHECK (char_length(travel_bio) <= 500),

    languages_spoken TEXT[] DEFAULT '{}',

    accommodation_preference TEXT
        CHECK (accommodation_preference IN ('hostel', 'hotel', 'homestay', 'any')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_travel_profiles_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

COMMIT;