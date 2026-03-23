import { Router } from "express";
import * as reportController from "../controllers/report.controller";
import { verifyToken } from "../middleware/auth.middleware";

const router = Router();

router.use(verifyToken);

/** GET /api/reports — List all reports */
router.get("/", reportController.getAll);

/** POST /api/reports — Generate report for an analysis */
router.post("/", reportController.generate);

/** GET /api/reports/:id — Get single report */
router.get("/:id", reportController.getOne);

/** GET /api/reports/:id/download — Download PDF */
router.get("/:id/download", reportController.download);

/** DELETE /api/reports/:id — Delete report */
router.delete("/:id", reportController.deleteReport);

export default router;