import { z } from "zod";

export const registerSchema = z
    .object({
        email: z.string().trim().email("Invalid email address").max(255, "Email is too long"),

        username: z
            .string()
            .trim()
            .min(3, "Username must contain at least 3 characters")
            .max(50, "Username cannot exceed 50 characters")
            .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers and underscores"),

        password: z
            .string()
            .min(8, "Password must contain at least 8 characters")
            .max(128, "Password cannot exceed 128 characters"),
    })
    .strict();

export type RegisterInput = z.infer<typeof registerSchema>;

export const verifyEmailSchema = z.object({
    userId: z.string().uuid(),
    otp: z.string().regex(/^\d{6}$/, "OTP must be exactly 6 digits"),
});

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export const resendOTPSchema = z.object({
    userId: z.string().uuid("Invalid user ID"),
});

export type ResendOTPInput = z.infer<typeof resendOTPSchema>;

export const loginSchema = z
    .object({
        email: z.string().trim().email("Invalid email address").max(255),
        password: z.string().min(1, "Password is required").max(128),
    })
    .strict();

export type LoginInput = z.infer<typeof loginSchema>;
