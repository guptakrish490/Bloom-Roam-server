import type { Request, Response } from "express";
import { registerUserService, verifyEmailService } from "./auth.service.js";
import { successResponse } from "../../shared/utils/api-response.util.js";
import type { RegisterInput, VerifyEmailInput } from "./auth.validation.js";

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
