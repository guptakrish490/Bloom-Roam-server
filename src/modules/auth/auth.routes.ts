import { Router } from "express";
import { registerUser, verifyEmail } from "./auth.controller.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.util.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { registerSchema, verifyEmailSchema } from "./auth.validation.js";

const router: Router = Router();

router.post("/register", validate(registerSchema), asyncHandler(registerUser));
router.post("/verify-email", validate(verifyEmailSchema), asyncHandler(verifyEmail));

export default router;
