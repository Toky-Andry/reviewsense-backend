import { Request, Response, NextFunction, RequestHandler } from "express";
import { ZodSchema, ZodError } from "zod";
import { errorResponse } from "../utils/response";

/**
 * Formats Zod validation errors into a readable object.
 */
function formatZodErrors(error: ZodError): Record<string, string> {
  const formatted: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    formatted[path || "root"] = issue.message;
  }
  return formatted;
}

/**
 * Middleware factory that validates req.body against a Zod schema.
 * Returns 400 with formatted errors if validation fails.
 */
export function validate(schema: ZodSchema): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      errorResponse(
        res,
        "Validation failed",
        400,
        formatZodErrors(result.error)
      );
      return;
    }

    // Replace body with parsed/transformed data
    req.body = result.data;
    next();
  };
}