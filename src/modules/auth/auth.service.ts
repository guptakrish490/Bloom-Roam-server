import { AppError } from "../../shared/errors/AppError.js";
import {
    createEmailVerification,
    createUserWithRole,
    findExistingUser,
} from "./auth.repository.js";
import argon2 from "argon2";
import type { RegisterInput } from "./auth.validation.js";
import { generateOTP, hashOTP } from "../../shared/utils/otp.util.js";
import { sendVerificationEmail } from "../../shared/services/email.service.js";

export const registerUserService = async (
    user: RegisterInput,
): Promise<{ id: string; message: string }> => {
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

    const otp = generateOTP();
    const otpHash = hashOTP(otp);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // store otp in email_verifications and send otp
    await createEmailVerification(createdUser.id, normalizedEmail, otpHash, expiresAt);
    await sendVerificationEmail(normalizedEmail, otp);

    // responds successfull and tell email verification in required

    return {
        id: createdUser.id,
        message: "Registration successful. Please verify your email.",
    };
};
