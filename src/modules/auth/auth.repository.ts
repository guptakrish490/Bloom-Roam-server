import type { ResendOTPResult, UserDetails, VerifyOTPResult } from "./auth.types.js";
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

        // 4. Commit transaction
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
    const query = `SELECT id FROM users
        WHERE LOWER(email)=LOWER($1) 
            OR LOWER(username)=LOWER($2)
        LIMIT 1;`;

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
             SET invalidated_at = NOW(), verified_at=NULL
             WHERE user_id = $1
               AND verified_at IS NULL`,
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
            `SELECT id, email_verified_at
             FROM users
             WHERE id = $1
             FOR UPDATE`,
            [userId],
        );

        if (userResult.rowCount === 0) {
            await client.query("COMMIT");
            return "USER_NOT_FOUND";
        }

        if (userResult.rows[0].email_verified_at) {
            await client.query("COMMIT");
            return "ALREADY_VERIFIED";
        }

        // 2. Fetch and lock the active OTP record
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
            return "OTP_NOT_FOUND";
        }

        const otpRecord = otpResult.rows[0];

        // 3. Check expiry
        if (new Date(otpRecord.expires_at).getTime() <= Date.now()) {
            await client.query(
                `UPDATE email_verifications
                 SET invalidated_at = NOW()
                 WHERE id = $1`,
                [otpRecord.id],
            );

            await client.query("COMMIT");
            return "OTP_EXPIRED";
        }

        // 4. Check maximum attempts
        if (otpRecord.attempts >= 5) {
            await client.query("COMMIT");
            return "MAX_ATTEMPTS";
        }

        // 5. Compare submitted hash with stored hash
        const submitted = Buffer.from(submittedHash, "hex");
        const stored = Buffer.from(otpRecord.code_hash, "hex");

        const isValid = submitted.length === stored.length && timingSafeEqual(submitted, stored);

        if (!isValid) {
            const newAttempts = otpRecord.attempts + 1;

            await client.query(
                `UPDATE email_verifications
                    SET attempts = $1::SMALLINT,
                        invalidated_at = CASE
                            WHEN $1::SMALLINT >= 5 THEN NOW()
                            ELSE invalidated_at
                        END
                    WHERE id = $2`,
                [newAttempts, otpRecord.id],
            );

            await client.query("COMMIT");

            return newAttempts >= 5 ? "MAX_ATTEMPTS" : "INVALID_OTP";
        }

        // 6. Mark OTP as verified
        await client.query(
            `UPDATE email_verifications
             SET verified_at = NOW()
             WHERE id = $1`,
            [otpRecord.id],
        );

        // 7. Update user's email verification status
        await client.query(
            `UPDATE users
             SET email_verified_at = NOW()
             WHERE id = $1`,
            [userId],
        );

        await client.query("COMMIT");

        return "VERIFIED";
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

        // 1. Lock the user row and retrieve their email verification status.
        const userResult = await client.query(
            `SELECT email, email_verified_at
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

        // 2. Check whether the email is already verified.
        if (user.email_verified_at !== null) {
            await client.query("ROLLBACK");
            return { status: "ALREADY_VERIFIED" };
        }

        // 3. Check the resend cooldown (60 seconds).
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

        // 4. Invalidate previous active OTPs.
        await client.query(
            `UPDATE email_verifications
             SET invalidated_at = NOW()
             WHERE user_id = $1
               AND verified_at IS NULL
               AND invalidated_at IS NULL`,
            [userId],
        );

        // 5. Insert the new OTP verification record.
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
