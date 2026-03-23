import { Request, Response, NextFunction } from "express";
import logger from "../lib/logger";

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

/** Global error handling middleware */
export function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  const statusCode = err.statusCode ?? 500;
  const message    = err.message ?? "Internal Server Error";

  logger.error(`${req.method} ${req.path} — ${message}`, {
    statusCode,
    stack: err.stack,
  });

  res.status(statusCode).json({
    success: false,
    error:   message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
}

/** Create a typed operational error */
export function createError(message: string, statusCode = 500): AppError {
  const err: AppError = new Error(message);
  err.statusCode      = statusCode;
  err.isOperational   = true;
  return err;
}