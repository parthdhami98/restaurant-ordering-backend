import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";

export interface ApiError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

/**
 * Centralized error middleware.
 * Sends consistent { success: false, message: string } and logs errors.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const apiErr = err as ApiError;
  const statusCode = apiErr?.statusCode ?? 500;
  const message = err instanceof Error ? err.message : "Internal server error";

  logger.error("Request error", { statusCode, message });

  res.status(statusCode).json({
    success: false,
    message,
  });
}
