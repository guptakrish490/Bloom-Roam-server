export type UserDetails = {
    email: string;
    username: string;
    password_hash: string;
};

export type VerifyOTPResult =
    | "VERIFIED"
    | "USER_NOT_FOUND"
    | "ALREADY_VERIFIED"
    | "OTP_NOT_FOUND"
    | "OTP_EXPIRED"
    | "INVALID_OTP"
    | "MAX_ATTEMPTS";
