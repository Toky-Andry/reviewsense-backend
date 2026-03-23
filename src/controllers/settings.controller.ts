import { Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import { successResponse, errorResponse } from "../utils/response";
import type { RequestWithUser } from "../middleware/auth.middleware";

const SELECT_USER = {
  id: true, email: true, name: true,
  company: true, timezone: true,
  language: true, plan: true,
  avatar: true, createdAt: true, updatedAt: true,
};

/** GET /api/settings */
export async function get(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where:  { id: req.user?.id },
      select: SELECT_USER,
    });
    if (!user) { errorResponse(res, "User not found", 404); return; }
    successResponse(res, { settings: user });
  } catch (err) { next(err); }
}

/** PATCH /api/settings */
export async function update(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name, company, timezone, language } = req.body as {
      name?: string; company?: string;
      timezone?: string; language?: string;
    };
    const updated = await prisma.user.update({
      where:  { id: req.user?.id },
      data:   { name, company, timezone, language },
      select: SELECT_USER,
    });
    successResponse(res, { settings: updated }, "Settings updated");
  } catch (err) { next(err); }
}

/** DELETE /api/settings/account */
export async function deleteAccount(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await prisma.user.delete({ where: { id: req.user?.id } });
    successResponse(res, null, "Account deleted successfully");
  } catch (err) { next(err); }
}