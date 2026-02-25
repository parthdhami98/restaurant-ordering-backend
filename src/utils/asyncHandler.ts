import { Request, Response, NextFunction } from "express";

type AsyncRouteHandler = (req: Request, res: Response, next: NextFunction) => Promise<void | Response>;

/**
 * Wraps async route handlers so rejected promises are passed to error middleware.
 */
export function asyncHandler(fn: AsyncRouteHandler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
