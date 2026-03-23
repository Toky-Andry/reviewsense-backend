import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { verifyToken } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import { registerSchema, loginSchema, updateProfileSchema } from "../utils/validators";

const router = Router();

/** POST /api/auth/register — Create a new account */
router.post("/register", validate(registerSchema), authController.register);

/** POST /api/auth/login — Authenticate and receive JWT */
router.post("/login", validate(loginSchema), authController.login);

/** GET /api/auth/me — Get current authenticated user */
router.get("/me", verifyToken, authController.getMe);

/** PUT /api/auth/profile — Update current user profile */
router.put("/profile", verifyToken, validate(updateProfileSchema), authController.updateProfile);

export default router;