import { Router } from "express";
import { registerUser } from "./auth.controller.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.util.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { registerSchema } from "./auth.validation.js";

const router: Router = Router();

router.post("/register", validate(registerSchema), asyncHandler(registerUser));

export default router;
