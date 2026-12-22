import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import cors from "cors";
import { CLIENT_URL } from "./configs/env.config.js";
import { pool } from "./configs/db.config.js";
import { errorHandler } from "./middlewares/errorHandling.middleware.js";
import authRoutes from "./modules/auth/auth.routes.js";
import { errorResponse, successResponse } from "./shared/utils/api-response.util.js";
import travelProfileRoutes from "./modules/travel-profile/travel-profile.routes.js";

const app: Express = express();

// Middleware
app.use(
    cors({
        origin: CLIENT_URL,
        credentials: true,
    }),
);
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use("/api/travel-profile", travelProfileRoutes);

// Health Check
app.get("/health", async (_req, res) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json(
            successResponse({
                database: "up",
                message: "Server is running",
            }),
        );
    } catch (error) {
        console.error("Database connection error:", error);
        res.status(500).json(errorResponse("Database connection failed", "DATABASE_UNAVAILABLE"));
    }
});

// Routes
app.use("/api/v1/auth", authRoutes);

// 404 Handler
app.use((_req, res) => {
    res.status(404).json(errorResponse("Cannot find given route!", "NOT_FOUND"));
});

// Global Error Handler
app.use(errorHandler);

export default app;
