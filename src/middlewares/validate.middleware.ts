import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../shared/errors/AppError.js";

export const validate = (schema: ZodType): RequestHandler => {
    return (req, _res, next) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            next(
                new AppError(
                    400,
                    result.error.issues.map((issue) => issue.message).join(", "),
                    "VALIDATION_ERROR",
                ),
            );
            return;
        }

        req.body = result.data;
        next();
    };
};
