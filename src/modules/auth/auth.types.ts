export type UserDetails = {
    email: string;
    username: string;
    password_hash: string;
};

export type VerifyOTPResult =
    | { status: "VERIFIED" }
    | { status: "USER_NOT_FOUND" }
    | { status: "ALREADY_VERIFIED" }
    | { status: "OTP_NOT_FOUND" }
    | { status: "OTP_EXPIRED" }
    | { status: "INVALID_OTP" }
    | { status: "MAX_ATTEMPTS"; lockedUntil: Date }
    | { status: "LOCKED"; lockedUntil: Date };

export type ResendOTPResult =
    | { status: "CREATED"; email: string }
    | { status: "USER_NOT_FOUND" }
    | { status: "ALREADY_VERIFIED" }
    | { status: "COOLDOWN" }
    | { status: "LOCKED"; lockedUntil: Date };

export type LoginUserRecord = {
    id: string;
    email: string;
    username: string;
    password_hash: string;
    email_verified_at: Date | null;
    roles: string[];
};

export type LoginResponse = {
    accessToken: string;
    user: {
        id: string;
        email: string;
        username: string;
        roles: string[];
    };
};
