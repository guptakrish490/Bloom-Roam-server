import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { createProfile, getMyProfile, updateMyProfile } from "./travel-profile.controller.js";

const router = Router();

router.use(requireAuth);

router.post("/", createProfile);
router.get("/me", getMyProfile);
router.patch("/me", updateMyProfile);

export default router;
