import { Router } from "express";
import authRoutes         from "./auth.routes";
import analysisRoutes     from "./analysis.routes";
import reportRoutes       from "./report.routes";
import notificationRoutes from "./notification.routes";
import alertRoutes        from "./alert.routes";
import settingsRoutes     from "./settings.routes";

const router = Router();

/** Auth endpoints */
router.use("/auth",          authRoutes);

/** Analysis endpoints */
router.use("/analyses",      analysisRoutes);

/** Report endpoints */
router.use("/reports",       reportRoutes);

/** Notification endpoints */
router.use("/notifications", notificationRoutes);

/** Alert rule endpoints */
router.use("/alerts",        alertRoutes);

/** Settings endpoints */
router.use("/settings",      settingsRoutes);

export default router;