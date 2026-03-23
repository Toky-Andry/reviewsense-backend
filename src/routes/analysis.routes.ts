import { Router } from "express";
import * as analysisController from "../controllers/analysis.controller";
import { verifyToken } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import { createAnalysisSchema } from "../utils/validators";

const router = Router();

router.use(verifyToken);

/** GET /api/analyses/dashboard — Get dashboard metrics */
router.get("/dashboard", analysisController.getDashboard);

/** GET /api/analyses — List all analyses (paginated) */
router.get("/", analysisController.getAll);

/** POST /api/analyses — Start a new analysis */
router.post("/", validate(createAnalysisSchema), analysisController.create);

/** GET /api/analyses/:id — Get single analysis */
router.get("/:id", analysisController.getOne);

/** DELETE /api/analyses/:id — Delete an analysis */
router.delete("/:id", analysisController.deleteAnalysis);

/** GET /api/analyses/:id/reviews — Get paginated reviews */
router.get("/:id/reviews", analysisController.getReviews);

export default router;