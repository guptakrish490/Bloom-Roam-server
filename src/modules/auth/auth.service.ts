import { AppError } from "../../shared/errors/AppError.js";
import {
    createEmailVerification,
    createResendOTP,
    createUserWithRole,
    findExistingUser,
    findUserByEmailWithRoles,
    verifyEmailOTP,
} from "./auth.repository.js";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import type { LoginInput, RegisterInput } from "./auth.validation.js";
import { generateOTP, hashOTP } from "../../shared/utils/otp.util.js";
import { sendVerificationEmail } from "../../shared/services/email.service.js";
import type { LoginResponse, ResendOTPResult, VerifyOTPResult } from "./auth.types.js";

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
    try {
        await createEmailVerification(createdUser.id, normalizedEmail, otpHash, expiresAt);
    } catch {
        throw new AppError(500, "Failed to create email verification record!");
    }

    try {
        await sendVerificationEmail(normalizedEmail, otp);
    } catch {
        throw new AppError(500, "Failed to send verification email!");
    }

    // responds successfull and tell email verification in required

    return {
        id: createdUser.id,
        message: "Registration successful. Please verify your email.",
    };
};

export const verifyEmailService = async (
    userId: string,
    otp: string,
): Promise<{ message: string }> => {
    // 1. Hash the OTP entered by the user
    const submittedHash = hashOTP(otp);

    // 2. Ask repository to verify it
    const result: VerifyOTPResult = await verifyEmailOTP(userId, submittedHash);

    // 3. Handle repository results
    switch (result.status) {
        case "VERIFIED":
            return {
                message: "Email verified successfully.",
            };

        case "USER_NOT_FOUND":
            throw new AppError(404, "User not found.");

        case "ALREADY_VERIFIED":
            throw new AppError(409, "Email is already verified.");

        case "OTP_NOT_FOUND":
            throw new AppError(404, "No active OTP found. Please request a new one.");

        case "OTP_EXPIRED":
            throw new AppError(400, "OTP has expired. Please request a new one.");

        case "INVALID_OTP":
            throw new AppError(400, "Invalid OTP.");

        case "MAX_ATTEMPTS":
            const remainingMs = result.lockedUntil.getTime() - Date.now();
            const remainingMinutes = Math.ceil(remainingMs / (1000 * 60));

            throw new AppError(
                429,
                `Maximum OTP attempts exceeded.Please try again after ${remainingMinutes} minute(s).`,
            );

        case "LOCKED": {
            const remainingMs = result.lockedUntil.getTime() - Date.now();
            const remainingMinutes = Math.ceil(remainingMs / (1000 * 60));

            throw new AppError(
                429,
                `Too many incorrect attempts. Please try again after ${remainingMinutes} minute(s).`,
            );
        }

        default:
            throw new AppError(500, "Email verification failed.");
    }
};

export const resendOTPService = async (userId: string): Promise<{ message: string }> => {
    const otp = generateOTP();
    const otpHash = hashOTP(otp);

    // Set OTP expiration to 5 minutes.
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // Create a new OTP record.
    const result: ResendOTPResult = await createResendOTP(userId, otpHash, expiresAt);

    // Handle repository results.
    switch (result.status) {
        case "USER_NOT_FOUND":
            throw new AppError(404, "User not found.");

        case "ALREADY_VERIFIED":
            throw new AppError(409, "Email is already verified.");

        case "COOLDOWN":
            throw new AppError(429, "Please wait before requesting another OTP.");

        case "CREATED":
            break;

        case "LOCKED": {
            const remainingMs = result.lockedUntil.getTime() - Date.now();

            const remainingMinutes = Math.ceil(remainingMs / (1000 * 60));

            throw new AppError(
                429,
                `Too many incorrect attempts. Please try again after ${remainingMinutes} minute(s).`,
            );
        }

        default:
            throw new AppError(500, "Failed to generate a new OTP.");
    }

    // Send the OTP to the registered email address.
    try {
        await sendVerificationEmail(result.email, otp);
    } catch {
        throw new AppError(500, "Failed to send verification email.");
    }

    return {
        message: "A new verification OTP has been sent to your email.",
    };
};

// Authenticate user credentials, enforce email verification, and issue a JWT
export const loginUserService = async (input: LoginInput): Promise<LoginResponse> => {
    const normalizedEmail = input.email.trim().toLowerCase();

    // 1. Find user and their assigned roles
    const user = await findUserByEmailWithRoles(normalizedEmail);
    if (!user) {
        throw new AppError(401, "Invalid email or password.");
    }

    // 2. Verify password against stored Argon2 hash
    const isPasswordValid = await argon2.verify(user.password_hash, input.password);
    if (!isPasswordValid) {
        throw new AppError(401, "Invalid email or password.");
    }

    // 3. Require email verification before allowing login
    if (!user.email_verified_at) {
        throw new AppError(403, "Please verify your email before logging in.");
    }

    // 4. Sign JWT access token
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new AppError(500, "JWT secret is not configured.");
    }

    const accessToken = jwt.sign({ sub: user.id, email: user.email, roles: user.roles }, secret, {
        expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as jwt.SignOptions["expiresIn"],
    });

    return {
        accessToken,
        user: {
            id: user.id,
            email: user.email,
            username: user.username,
            roles: user.roles,
        },
    };
};
