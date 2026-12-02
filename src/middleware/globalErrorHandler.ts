import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError.js";

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.error(err.stack);

  const statusCode = err instanceof AppError ? err.statusCode : 500;

  const message =
    err instanceof AppError ? err.message : "Internal Server Error";

  const errors = err instanceof AppError ? err.errors : undefined;

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors !== undefined && { errors }),
  });
};

export default globalErrorHandler;