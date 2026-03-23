import { Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import {
  successResponse, errorResponse,
} from "../utils/response";
import type { RequestWithUser } from "../middleware/auth.middleware";

/** GET /api/notifications */
export async function getAll(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user?.id ?? "";
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where:   { userId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.notification.count({ where: { userId, read: false } }),
    ]);
    successResponse(res, { notifications, unreadCount });
  } catch (err) { next(err); }
}

/** PATCH /api/notifications/read-all */
export async function markAllRead(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user?.id, read: false },
      data:  { read: true },
    });
    successResponse(res, null, "All notifications marked as read");
  } catch (err) { next(err); }
}

/** PATCH /api/notifications/:id/read */
export async function markOneRead(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const notification = await prisma.notification.findFirst({
      where: { id: req.params["id"], userId: req.user?.id },
    });
    if (!notification) { errorResponse(res, "Notification not found", 404); return; }
    const updated = await prisma.notification.update({
      where: { id: req.params["id"] },
      data:  { read: true },
    });
    successResponse(res, { notification: updated });
  } catch (err) { next(err); }
}

/** DELETE /api/notifications/:id */
export async function deleteNotification(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const existing = await prisma.notification.findFirst({
      where: { id: req.params["id"], userId: req.user?.id },
    });
    if (!existing) { errorResponse(res, "Notification not found", 404); return; }
    await prisma.notification.delete({ where: { id: req.params["id"] } });
    successResponse(res, null, "Notification deleted");
  } catch (err) { next(err); }
}