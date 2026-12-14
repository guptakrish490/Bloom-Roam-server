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
