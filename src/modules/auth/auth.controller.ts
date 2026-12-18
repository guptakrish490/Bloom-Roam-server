import type { Request, Response } from "express";
import {
    loginUserService,
    registerUserService,
    resendOTPService,
    verifyEmailService,
} from "./auth.service.js";
import { successResponse } from "../../shared/utils/api-response.util.js";
import type {
    LoginInput,
    RegisterInput,
    ResendOTPInput,
    VerifyEmailInput,
} from "./auth.validation.js";

export const registerUser = async (req: Request, res: Response): Promise<void> => {
    const user: RegisterInput = req.body;

    const newUser = await registerUserService(user);

    res.status(201).json(successResponse(newUser));
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
    const body: VerifyEmailInput = req.body;

    const message = await verifyEmailService(body.userId, body.otp);

    res.status(200).json(successResponse(message));
};

export const resendOTP = async (req: Request, res: Response): Promise<void> => {
    const user: ResendOTPInput = req.body;

    const result = await resendOTPService(user.userId);

    res.status(200).json(successResponse(result));
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
    const body: LoginInput = req.body;

    const { accessToken, ...userData } = await loginUserService(body);

    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json(successResponse(userData));
};
