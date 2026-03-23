import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { createError } from "./errorHandler";
import prisma from "../lib/prisma";

export interface AuthRequest extends Request {
  userId?: string;
  userPlan?: string;
}

interface JwtPayload {
  userId: string;
  email:  string;
  plan:   string;
}

/** Verify JWT token and attach user to request */
export async function authMiddleware(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      throw createError("Authorization token required", 401);
    }

    const token   = authHeader.split(" ")[1];
    const secret  = process.env.JWT_SECRET;

    if (!secret) throw createError("JWT secret not configured", 500);

    const decoded = jwt.verify(token, secret) as JwtPayload;

    // Verify user still exists in database
    const user = await prisma.user.findUnique({
      where:  { id: decoded.userId },
      select: { id: true, plan: true },
    });

    if (!user) throw createError("User not found", 401);

    req.userId   = user.id;
    req.userPlan = user.plan;

    next();
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) {
      next(createError("Invalid or expired token", 401));
    } else {
      next(err);
    }
  }
}