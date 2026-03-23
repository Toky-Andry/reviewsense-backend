import { Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma";
import logger from "../lib/logger";
import { addEmailJob } from "../jobs/email.job";
import {
  successResponse,
  createdResponse,
  errorResponse,
} from "../utils/response";
import type { RequestWithUser } from "../middleware/auth.middleware";

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS ?? "12", 10);

/** Generate a signed JWT token for a user */
function generateToken(payload: {
  userId: string;
  email:  string;
  plan:   string;
}): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");

  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  } as jwt.SignOptions);
}

/** POST /api/auth/register */
export async function register(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name, email, password } = req.body as {
      name: string; email: string; password: string;
    };

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      errorResponse(res, "Email already in use", 409);
      return;
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });

    const token = generateToken({ userId: user.id, email: user.email, plan: user.plan });

    await addEmailJob("welcome", { name: user.name, email: user.email }, user.id);

    logger.info("User registered", { email });

    const { password: _, ...userWithoutPassword } = user;
    createdResponse(res, { user: userWithoutPassword, token }, "Account created");
  } catch (err) {
    next(err);
  }
}

/** POST /api/auth/login */
export async function login(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = req.body as { email: string; password: string };

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      errorResponse(res, "Invalid email or password", 401);
      return;
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      errorResponse(res, "Invalid email or password", 401);
      return;
    }

    const token = generateToken({ userId: user.id, email: user.email, plan: user.plan });

    logger.info("User logged in", { email });

    const { password: _, ...userWithoutPassword } = user;
    successResponse(res, { user: userWithoutPassword, token }, "Login successful");
  } catch (err) {
    next(err);
  }
}

/** GET /api/auth/me */
export async function getMe(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where:  { id: req.user?.id },
      select: {
        id: true, email: true, name: true,
        company: true, timezone: true,
        language: true, plan: true,
        avatar: true, createdAt: true, updatedAt: true,
      },
    });

    if (!user) { errorResponse(res, "User not found", 404); return; }
    successResponse(res, { user });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/auth/me */
export async function updateProfile(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name, company, timezone, language } = req.body as {
      name?: string; company?: string;
      timezone?: string; language?: string;
    };

    const user = await prisma.user.update({
      where: { id: req.user?.id },
      data:  { name, company, timezone, language },
      select: {
        id: true, email: true, name: true,
        company: true, timezone: true,
        language: true, plan: true, updatedAt: true,
      },
    });

    successResponse(res, { user }, "Profile updated");
  } catch (err) {
    next(err);
  }
}