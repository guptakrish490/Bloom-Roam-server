import type { UserDetails } from "./auth.types.js";
import { pool } from "../../configs/db.config.js";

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
