import { Router } from "express";
import * as settingsController from "../controllers/settings.controller";
import { verifyToken } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import { updateProfileSchema } from "../utils/validators";

const router = Router();

router.use(verifyToken);

/** GET /api/settings — Get user settings */
router.get("/", settingsController.get);

/** PUT /api/settings — Update user settings */
router.put("/", validate(updateProfileSchema), settingsController.update);

/** DELETE /api/settings/account — Delete account permanently */
router.delete("/account", settingsController.deleteAccount);

export default router;