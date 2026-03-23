import { Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import {
  successResponse, createdResponse, errorResponse,
} from "../utils/response";
import type { RequestWithUser } from "../middleware/auth.middleware";

/** GET /api/alerts */
export async function getAll(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const alerts = await prisma.alertRule.findMany({
      where:   { userId: req.user?.id },
      orderBy: { createdAt: "desc" },
    });
    successResponse(res, { alerts });
  } catch (err) { next(err); }
}

/** POST /api/alerts */
export async function create(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name, type, threshold } = req.body as {
      name: string; type: never; threshold: number;
    };
    const alert = await prisma.alertRule.create({
      data: { userId: req.user?.id ?? "", name, type, threshold },
    });
    createdResponse(res, { alert }, "Alert rule created");
  } catch (err) { next(err); }
}

/** PATCH /api/alerts/:id */
export async function update(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const existing = await prisma.alertRule.findFirst({
      where: { id: req.params["id"], userId: req.user?.id },
    });
    if (!existing) { errorResponse(res, "Alert rule not found", 404); return; }

    const { name, active, threshold } = req.body as {
      name?: string; active?: boolean; threshold?: number;
    };
    const updated = await prisma.alertRule.update({
      where: { id: req.params["id"] },
      data:  { name, active, threshold },
    });
    successResponse(res, { alert: updated }, "Alert rule updated");
  } catch (err) { next(err); }
}

/** DELETE /api/alerts/:id */
export async function deleteAlert(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const existing = await prisma.alertRule.findFirst({
      where: { id: req.params["id"], userId: req.user?.id },
    });
    if (!existing) { errorResponse(res, "Alert rule not found", 404); return; }
    await prisma.alertRule.delete({ where: { id: req.params["id"] } });
    successResponse(res, null, "Alert rule deleted");
  } catch (err) { next(err); }
}