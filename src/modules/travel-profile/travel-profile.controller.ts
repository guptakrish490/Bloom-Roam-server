import type { Request, Response } from "express";
import type { AuthUser } from "../../middlewares/auth.middleware.js";
import { AppError } from "../../shared/errors/AppError.js";
import { successResponse } from "../../shared/utils/api-response.util.js";
import {
    createTravelProfileService,
    getMyTravelProfileService,
    updateTravelProfileService,
} from "./travel-profile.service.js";
import {
    createTravelProfileSchema,
    updateTravelProfileSchema,
} from "./travel-profile.validation.js";

const getUserId = (req: Request): string => {
    const user = (req as Request & { user?: AuthUser }).user;
    if (!user?.sub) {
        throw new AppError(401, "Authentication required.", "UNAUTHORIZED");
    }
    return user.sub;
};

export const createProfile = async (req: Request, res: Response): Promise<void> => {
    const parsed = createTravelProfileSchema.safeParse(req.body);
    if (!parsed.success) {
        throw new AppError(
            400,
            parsed.error.issues[0]?.message ?? "Invalid travel profile data.",
            "VALIDATION_ERROR",
        );
    }

    const profile = await createTravelProfileService(getUserId(req), parsed.data);
    res.status(201).json(successResponse(profile));
};

export const getMyProfile = async (req: Request, res: Response): Promise<void> => {
    const profile = await getMyTravelProfileService(getUserId(req));
    res.status(200).json(successResponse(profile));
};

export const updateMyProfile = async (req: Request, res: Response): Promise<void> => {
    const parsed = updateTravelProfileSchema.safeParse(req.body);
    if (!parsed.success) {
        throw new AppError(
            400,
            parsed.error.issues[0]?.message ?? "Invalid travel profile update data.",
            "VALIDATION_ERROR",
        );
    }

    const profile = await updateTravelProfileService(getUserId(req), parsed.data);
    res.status(200).json(successResponse(profile));
};
