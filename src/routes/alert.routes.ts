import { Router } from "express";
import * as alertController from "../controllers/alert.controller";
import { verifyToken } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import { createAlertSchema, updateAlertSchema } from "../utils/validators";

const router = Router();

router.use(verifyToken);

/** GET /api/alerts — Get all alert rules */
router.get("/", alertController.getAll);

/** POST /api/alerts — Create alert rule */
router.post("/", validate(createAlertSchema), alertController.create);

/** PUT /api/alerts/:id — Update alert rule */
router.put("/:id", validate(updateAlertSchema), alertController.update);

/** DELETE /api/alerts/:id — Delete alert rule */
router.delete("/:id", alertController.deleteAlert);

export default router;