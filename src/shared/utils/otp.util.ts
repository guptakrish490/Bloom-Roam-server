import {
    createHmac,
    randomInt,
    timingSafeEqual
} from "node:crypto";

import { OTP_SECRET } from "../../configs/env.config.js";

export const generateOTP = (): string =>
    randomInt(100000, 1000000).toString();

export const hashOTP = (otp: string): string =>
    createHmac("sha256", OTP_SECRET)
        .update(otp)
        .digest("hex");

export const compareOTP = (
    otp: string,
    storedHash: string
): boolean => {
    const submitted = Buffer.from(hashOTP(otp), "hex");
    const stored = Buffer.from(storedHash, "hex");

    return stored.length === submitted.length &&
        timingSafeEqual(submitted, stored);
};