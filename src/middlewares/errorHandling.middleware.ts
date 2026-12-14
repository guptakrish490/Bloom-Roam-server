import type { NextFunction, Request, Response } from "express";
import { AppError } from "../shared/errors/AppError.js";
import { errorResponse } from "../shared/utils/api-response.util.js";

export const errorHandler = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction,
): void => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json(errorResponse(err.message, err.code));
        return;
    }

    console.error(err);

    res.status(500).json(errorResponse("Internal Server Error", "INTERNAL_SERVER_ERROR"));
};
