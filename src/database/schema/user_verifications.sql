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