import express, { type Express } from "express";
import cors from "cors";
import { CLIENT_URL } from "./configs/env.config.js";
import { pool } from "./configs/db.config.js";
import errorHandler from "./shared/errors/error-handler.js";

const app: Express = express();

// Middleware
app.use(
    cors({
        origin: CLIENT_URL,
        credentials: true,
    }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get("/health", async (_req, res) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json({
            success: true,
            database: "up",
            message: "Server is running",
        });
    } catch (error) {
        console.error("Database connection error:", error);

        res.status(500).json({
            success: false,
            database: "down",
            message: "Database connection failed",
        });
    }
});

// Routes
// example - app.use("/api/products", productRoutes);

// 404 Handler
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

// Global Error Handler
app.use(errorHandler);

export default app;
