import { Router } from "express";
import * as notificationController from "../controllers/notification.controller";
import { verifyToken } from "../middleware/auth.middleware";

const router = Router();

router.use(verifyToken);

/** GET /api/notifications — Get all notifications */
router.get("/", notificationController.getAll);

/** PUT /api/notifications/read-all — Mark all as read */
router.put("/read-all", notificationController.markAllRead);

/** PUT /api/notifications/:id/read — Mark one as read */
router.put("/:id/read", notificationController.markOneRead);

/** DELETE /api/notifications/:id — Delete notification */
router.delete("/:id", notificationController.deleteNotification);

export default router;