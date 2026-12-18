import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "../shared/errors/AppError.js";

export type AuthUser = {
    sub: string;
    email: string;
    roles: string[];
};

// Middleware to verify Bearer JWT tokens on protected routes
export const requireAuth = (req: Request, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new AppError(401, "Authentication required.");
    }

    const token = authHeader.slice(7);
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new AppError(500, "JWT secret is not configured.");
    }

    try {
        const decoded = jwt.verify(token, secret) as AuthUser;
        (req as Request & { user?: AuthUser }).user = decoded;
        next();
    } catch {
        throw new AppError(401, "Invalid or expired token.");
    }
};
