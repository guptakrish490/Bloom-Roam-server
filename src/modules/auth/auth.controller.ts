import type { Request, Response } from "express";
import { registerUserService } from "./auth.service.js";
import { successResponse } from "../../shared/utils/api-response.util.js";
import type { RegisterInput } from "./auth.validation.js";

export const registerUser = async (req: Request, res: Response): Promise<void> => {
    const user: RegisterInput = req.body;

    const newUser = await registerUserService(user);

    res.status(201).json(
        successResponse({
            id: newUser?.id,
        }),
    );
};
