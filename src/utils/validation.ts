import type { ApiError } from "../middleware/errorHandler";

export interface ValidationResult<T> {
  ok: true;
  data: T;
}
export interface ValidationError {
  ok: false;
  message: string;
  statusCode?: number;
}

export type ValidateResult<T> = ValidationResult<T> | ValidationError;

export function isValidationError<T>(r: ValidateResult<T>): r is ValidationError {
  return !r.ok;
}

/**
 * Create an error that error middleware will use (statusCode + message).
 */
export function validationError(message: string, statusCode = 400): ApiError {
  const err = new Error(message) as ApiError;
  err.statusCode = statusCode;
  err.isOperational = true;
  return err;
}
