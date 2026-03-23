import { Response } from "express";

/**
 * Send a successful JSON response.
 */
export function successResponse<T>(
  res:        Response,
  data:       T,
  message     = "Success",
  statusCode  = 200
): void {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

/**
 * Send an error JSON response.
 */
export function errorResponse(
  res:        Response,
  error:      string,
  statusCode  = 400,
  details?:   unknown
): void {
  res.status(statusCode).json({
    success: false,
    error,
    ...(details !== undefined && { details }),
  });
}

/**
 * Send a paginated JSON response.
 */
export function paginatedResponse<T>(
  res:    Response,
  data:   T[],
  total:  number,
  page:   number,
  limit:  number
): void {
  const totalPages = Math.ceil(total / limit);

  res.status(200).json({
    success: true,
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  });
}

/**
 * Send a 201 Created response.
 */
export function createdResponse<T>(
  res:      Response,
  data:     T,
  message = "Created successfully"
): void {
  successResponse(res, data, message, 201);
}

/**
 * Send a 204 No Content response.
 */
export function noContentResponse(res: Response): void {
  res.status(204).send();
}