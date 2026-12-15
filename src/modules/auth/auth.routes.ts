import { Router } from "express";
import { registerUser, resendOTP, verifyEmail } from "./auth.controller.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.util.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { registerSchema, resendOTPSchema, verifyEmailSchema } from "./auth.validation.js";

const router: Router = Router();

router.post("/register", validate(registerSchema), asyncHandler(registerUser));
router.post("/verify-email", validate(verifyEmailSchema), asyncHandler(verifyEmail));
router.post("/resend-otp", validate(resendOTPSchema), asyncHandler(resendOTP));

export default router;
