
import { Resend } from "resend";
import { RESEND_API_KEY, EMAIL_FROM } from "../../configs/env.config.js";

const resend = new Resend(RESEND_API_KEY);

export const sendVerificationEmail = async (
    email: string,
    otp: string
): Promise<void> => {
    const { error } = await resend.emails.send({
        from: EMAIL_FROM,
        to: email,
        subject: "Verify your Bloom & Roam email",
        html:
            `<div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
                <h2>Welcome to Bloom & Roam!</h2>
                <p>Use the following OTP to verify your email address:</p>
                <h1 style="letter-spacing: 8px;">${otp}</h1>
                <p>This OTP expires in 5 minutes.</p>
                <p>If you did not create an account, you can ignore this email.</p>
            </div>`,
    });

    if (error) {
        console.error("Resend email error:", error);
        throw new Error("Failed to send verification email.");
    }
};