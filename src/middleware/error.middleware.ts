import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import jwt from "jsonwebtoken";
import logger from "../lib/logger";

interface ErrorWithStatus extends Error {
  statusCode?: number;
  status?:     number;
}

/**
 * Global Express error handler.
 * Maps known error types to appropriate HTTP responses.
 */
export function errorHandler(
  err:  ErrorWithStatus,
  req:  Request,
  res:  Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  logger.error(err.message, {
    stack:  err.stack,
    method: req.method,
    path:   req.path,
  });

  // ─── Prisma errors ──────────────────────────────────────────────────────────
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002":
        res.status(409).json({
          success: false,
          error:   "Resource already exists",
          details: err.meta,
        });
        return;
      case "P2025":
        res.status(404).json({
          success: false,
          error:   "Resource not found",
        });
        return;
      default:
        res.status(400).json({
          success: false,
          error:   "Database error",
          details: err.meta,
        });
        return;
    }
  }

  // ─── Zod validation errors ───────────────────────────────────────────────────
  if (err instanceof ZodError) {
    const details: Record<string, string> = {};
    for (const issue of err.issues) {
      const path = issue.path.join(".");
      details[path || "root"] = issue.message;
    }
    res.status(400).json({
      success: false,
      error:   "Validation failed",
      details,
    });
    return;
  }

  // ─── JWT errors ──────────────────────────────────────────────────────────────
  if (err instanceof jwt.JsonWebTokenError) {
    res.status(401).json({ success: false, error: "Invalid token" });
    return;
  }

  if (err instanceof jwt.TokenExpiredError) {
    res.status(401).json({ success: false, error: "Token expired" });
    return;
  }

  // ─── JSON syntax errors ───────────────────────────────────────────────────────
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ success: false, error: "Invalid JSON body" });
    return;
  }

  // ─── Custom status code errors ───────────────────────────────────────────────
  const statusCode = err.statusCode ?? err.status ?? 500;
  const message    =
    statusCode < 500 ? err.message : "Internal server error";

  res.status(statusCode).json({ success: false, error: message });
}