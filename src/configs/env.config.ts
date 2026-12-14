import dotenv from "dotenv";
dotenv.config();

export const NODE_ENV = String(process.env.NODE_ENV);
export const PORT = Number(process.env.PORT) || 3000;
export const CLIENT_URL = String(process.env.CLIENT_URL);
export const DATABASE_URL = String(process.env.DATABASE_URL);
export const OTP_SECRET = String(process.env.OTP_SECRET);
export const RESEND_API_KEY = String(process.env.RESEND_API_KEY);
export const EMAIL_FROM = String(process.env.EMAIL_FROM);
