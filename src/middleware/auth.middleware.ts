import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma";
import logger from "../lib/logger";
import { errorResponse } from "../utils/response";

export interface RequestWithUser extends Request {
  user?: {
    id:    string;
    email: string;
    plan:  string;
  };
}

interface JwtPayload {
  userId: string;
  email:  string;
  plan:   string;
}

/**
 * Middleware to verify JWT token from Authorization header or cookie.
 * Attaches user object to req.user if valid.
 */
export async function verifyToken(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token: string | undefined;

    // 1. Try Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    // 2. Try cookie fallback
    if (!token && req.cookies?.token) {
      token = req.cookies.token as string;
    }

    if (!token) {
      errorResponse(res, "Authorization token required", 401);
      return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      errorResponse(res, "Server configuration error", 500);
      return;
    }

    // Verify and decode token
    const decoded = jwt.verify(token, secret) as JwtPayload;

    // Check user still exists in DB
    const user = await prisma.user.findUnique({
      where:  { id: decoded.userId },
      select: { id: true, email: true, plan: true },
    });

    if (!user) {
      errorResponse(res, "User not found", 401);
      return;
    }

    req.user = {
      id:    user.id,
      email: user.email,
      plan:  user.plan,
    };

    logger.debug(`Authenticated request: ${user.email} → ${req.method} ${req.path}`);
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      errorResponse(res, "Token expired", 401);
    } else if (err instanceof jwt.JsonWebTokenError) {
      errorResponse(res, "Invalid token", 401);
    } else {
      next(err);
    }
  }
}