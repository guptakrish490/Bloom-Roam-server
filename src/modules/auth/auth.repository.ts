import type {
    LoginUserRecord,
    ResendOTPResult,
    UserDetails,
    VerifyOTPResult,
} from "./auth.types.js";
import { pool } from "../../configs/db.config.js";
import { timingSafeEqual } from "crypto";

export const createUserWithRole = async (user: UserDetails): Promise<{ id: string } | null> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Create user
        const userQuery = `
            INSERT INTO users (email, username, password_hash)
            VALUES ($1, $2, $3)
            RETURNING id;
        `;

        const userResult = await client.query<{ id: string }>(userQuery, [
            user.email,
            user.username,
            user.password_hash,
        ]);

        const createdUser = userResult.rows[0];

        if (!createdUser) {
            throw new Error("User creation failed");
        }

        // 2. Get default USER role
        const roleQuery = `
            SELECT id FROM roles
            WHERE name = 'USER';
        `;

        const roleResult = await client.query<{ id: number }>(roleQuery);

        const userRole = roleResult.rows[0];

        if (!userRole) {
            throw new Error("Default USER role not found");
        }

        // 3. Assign role to user
        const assignRoleQuery = `
            INSERT INTO user_roles (user_id, role_id)
            VALUES ($1, $2);
        `;

        await client.query(assignRoleQuery, [createdUser.id, userRole.id]);

        await client.query("COMMIT");

        return createdUser;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const findExistingUser = async (
    email: string,
    username: string,
): Promise<{ id: string } | null> => {
    const query = `
        SELECT id FROM users
        WHERE LOWER(email) = LOWER($1)
           OR LOWER(username) = LOWER($2)
        LIMIT 1;
    `;

    const result = await pool.query<{ id: string }>(query, [email, username]);

    return result.rows[0] ?? null;
};

export const createEmailVerification = async (
    userId: string,
    email: string,
    codeHash: string,
    expiresAt: Date,
): Promise<void> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Invalidate previous active OTPs
        await client.query(
            `UPDATE email_verifications
             SET invalidated_at = NOW()
             WHERE user_id = $1
               AND verified_at IS NULL
               AND invalidated_at IS NULL`,
            [userId],
        );

        // Insert new OTP
        await client.query(
            `INSERT INTO email_verifications
                (user_id, email, code_hash, expires_at)
             VALUES ($1, $2, $3, $4)`,
            [userId, email, codeHash, expiresAt],
        );

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const verifyEmailOTP = async (
    userId: string,
    submittedHash: string,
): Promise<VerifyOTPResult> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Check whether user exists and lock the user row
        const userResult = await client.query(
            `SELECT email_verified_at,
                    email_verification_attempts,
                    email_verification_locked_until
             FROM users
             WHERE id = $1
             FOR UPDATE`,
            [userId],
        );

        if (userResult.rowCount === 0) {
            await client.query("ROLLBACK");
            return { status: "USER_NOT_FOUND" };
        }

        const user: {
            email_verified_at: Date | null;
            email_verification_attempts: number;
            email_verification_locked_until: Date | null;
        } = userResult.rows[0];
        const lockedUntil = user.email_verification_locked_until;

        if (user.email_verified_at) {
            await client.query("ROLLBACK");
            return { status: "ALREADY_VERIFIED" };
        }

        // 2. Check whether user is currently locked
        if (
            user.email_verification_locked_until &&
            new Date(user.email_verification_locked_until) > new Date()
        ) {
            await client.query("ROLLBACK");
            return {
                status: "LOCKED",
                lockedUntil: user.email_verification_locked_until,
            };
        }

        // 3. Reset attempts if previous lockout has expired
        if (lockedUntil && new Date(lockedUntil).getTime() <= Date.now()) {
            await client.query(
                `UPDATE users
                 SET email_verification_attempts = 0,
                     email_verification_locked_until = NULL
                 WHERE id = $1`,
                [userId],
            );
        }

        // 4. Fetch and lock the active OTP record
        const otpResult = await client.query(
            `SELECT id, code_hash, attempts, expires_at
             FROM email_verifications
             WHERE user_id = $1
               AND verified_at IS NULL
               AND invalidated_at IS NULL
             ORDER BY created_at DESC
             LIMIT 1
             FOR UPDATE`,
            [userId],
        );

        if (otpResult.rowCount === 0) {
            await client.query("COMMIT");
            return { status: "OTP_NOT_FOUND" };
        }

        const otpRecord = otpResult.rows[0];

        // 5. Check OTP expiry
        if (new Date(otpRecord.expires_at).getTime() <= Date.now()) {
            await client.query(
                `UPDATE email_verifications
                 SET invalidated_at = NOW()
                 WHERE id = $1`,
                [otpRecord.id],
            );

            await client.query("COMMIT");
            return { status: "OTP_EXPIRED" };
        }

        // 6. Check OTP-specific maximum attempts
        if (otpRecord.attempts >= 5) {
            await client.query("COMMIT");

            if (!user.email_verification_locked_until) {
                throw new Error("OTP maximum attempts reached without an active lockout");
            }

            return {
                status: "MAX_ATTEMPTS",
                lockedUntil: user.email_verification_locked_until,
            };
        }

        // 7. Compare submitted hash with stored hash
        const submitted = Buffer.from(submittedHash, "hex");
        const stored = Buffer.from(otpRecord.code_hash, "hex");

        const isValid = submitted.length === stored.length && timingSafeEqual(submitted, stored);

        if (!isValid) {
            // Increment attempts for this OTP
            await client.query(
                `UPDATE email_verifications
                 SET attempts = attempts + 1,
                     invalidated_at = CASE
                         WHEN attempts + 1 >= 5 THEN NOW()
                         ELSE invalidated_at
                     END
                 WHERE id = $1`,
                [otpRecord.id],
            );

            // Increment global user-level failed attempts
            const attemptsResult = await client.query(
                `UPDATE users
                 SET email_verification_attempts =
                        email_verification_attempts + 1,
                     email_verification_locked_until = CASE
                         WHEN email_verification_attempts + 1 >= 5
                         THEN NOW() + INTERVAL '15 minutes'
                         ELSE email_verification_locked_until
                     END
                 WHERE id = $1
                 RETURNING email_verification_attempts, email_verification_locked_until`,
                [userId],
            );

            const attemptRow = attemptsResult.rows[0];

            if (!attemptRow) {
                throw new Error("Failed to update verification attempts");
            }

            const totalAttempts = attemptRow.email_verification_attempts;
            const newLockedUntil = attemptRow.email_verification_locked_until;

            await client.query("COMMIT");

            return totalAttempts >= 5
                ? { status: "MAX_ATTEMPTS", lockedUntil: newLockedUntil }
                : { status: "INVALID_OTP" };
        }

        // 8. Mark OTP as verified
        await client.query(
            `UPDATE email_verifications
             SET verified_at = NOW()
             WHERE id = $1`,
            [otpRecord.id],
        );

        // 9. Update user and reset global attempts
        await client.query(
            `UPDATE users
             SET email_verified_at = NOW(),
                 email_verification_attempts = 0,
                 email_verification_locked_until = NULL
             WHERE id = $1`,
            [userId],
        );

        await client.query("COMMIT");

        return { status: "VERIFIED" };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const createResendOTP = async (
    userId: string,
    codeHash: string,
    expiresAt: Date,
): Promise<ResendOTPResult> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Lock user row and retrieve verification details
        const userResult = await client.query(
            `SELECT email,
                    email_verified_at,
                    email_verification_locked_until
             FROM users
             WHERE id = $1
             FOR UPDATE`,
            [userId],
        );

        if (userResult.rowCount === 0) {
            await client.query("ROLLBACK");
            return { status: "USER_NOT_FOUND" };
        }

        const user = userResult.rows[0];
        const lockedUntil = user.email_verification_locked_until;

        // 2. Check whether email is already verified
        if (user.email_verified_at) {
            await client.query("ROLLBACK");
            return { status: "ALREADY_VERIFIED" };
        }

        // 3. Check whether user is locked
        if (
            user.email_verification_locked_until &&
            new Date(user.email_verification_locked_until) > new Date()
        ) {
            await client.query("ROLLBACK");
            return {
                status: "LOCKED",
                lockedUntil: user.email_verification_locked_until,
            };
        }

        // 4. Reset attempts if previous lockout has expired
        if (lockedUntil && new Date(lockedUntil).getTime() <= Date.now()) {
            await client.query(
                `UPDATE users
                 SET email_verification_attempts = 0,
                     email_verification_locked_until = NULL
                 WHERE id = $1`,
                [userId],
            );
        }

        // 5. Check resend cooldown (60 seconds)
        const latestOTPResult = await client.query(
            `SELECT created_at
             FROM email_verifications
             WHERE user_id = $1
             ORDER BY created_at DESC
             LIMIT 1`,
            [userId],
        );

        if (latestOTPResult.rowCount !== 0) {
            const latestCreatedAt = new Date(latestOTPResult.rows[0].created_at);

            const elapsedTime = Date.now() - latestCreatedAt.getTime();

            if (elapsedTime < 60 * 1000) {
                await client.query("ROLLBACK");
                return { status: "COOLDOWN" };
            }
        }

        // 6. Invalidate previous active OTPs
        await client.query(
            `UPDATE email_verifications
             SET invalidated_at = NOW()
             WHERE user_id = $1
               AND verified_at IS NULL
               AND invalidated_at IS NULL`,
            [userId],
        );

        // 7. Insert new OTP
        await client.query(
            `INSERT INTO email_verifications
                (user_id, email, code_hash, attempts, expires_at)
             VALUES ($1, $2, $3, 0, $4)`,
            [userId, user.email, codeHash, expiresAt],
        );

        await client.query("COMMIT");

        return {
            status: "CREATED",
            email: user.email,
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

// Fetch user details along with all assigned role names for login
export const findUserByEmailWithRoles = async (email: string): Promise<LoginUserRecord | null> => {
    const query = `
        SELECT
            u.id,
            u.email,
            u.username,
            u.password_hash,
            u.email_verified_at,
            COALESCE(array_agg(r.name) FILTER (WHERE r.name IS NOT NULL), '{}') AS roles
        FROM users u
        LEFT JOIN user_roles ur ON ur.user_id = u.id
        LEFT JOIN roles r ON r.id = ur.role_id
        WHERE LOWER(u.email) = LOWER($1)
        GROUP BY u.id
        LIMIT 1;
    `;

    const result = await pool.query<LoginUserRecord>(query, [email]);
    return result.rows[0] ?? null;
};
