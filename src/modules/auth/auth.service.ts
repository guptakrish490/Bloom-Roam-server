import { AppError } from "../../shared/errors/AppError.js";
import { createUserWithRole, findExistingUser } from "./auth.repository.js";
import argon2 from "argon2";
import type { RegisterInput } from "./auth.validation.js";

export const registerUserService = async (user: RegisterInput): Promise<{ id: string } | null> => {
    const { email, username, password } = user;

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    const existingUser = await findExistingUser(normalizedEmail, normalizedUsername);
    if (existingUser) {
        throw new AppError(409, "User already exists!");
    }

    const password_hash = await argon2.hash(password);
    const createdUser = await createUserWithRole({
        email: normalizedEmail,
        username: normalizedUsername,
        password_hash,
    });

    if (!createdUser) {
        throw new AppError(500, "Failed to create user");
    }

    return createdUser;
};
