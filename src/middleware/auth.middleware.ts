import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env.js";
import AppError from "../utils/AppError.js";

type Role = "attendee" | "organizer";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        role: Role;
      };
    }
  }
}

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authorization = req.headers.authorization;

      if (!authorization) {
        throw new AppError(401, "Unauthorized access!!");
      }

      const token = authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : authorization;

      const decode = jwt.verify(
        token,
        config.jwt_secret,
      ) as JwtPayload;

      if (
        !Number.isInteger(decode.id) ||
        decode.id <= 0 ||
        (decode.role !== "attendee" && decode.role !== "organizer")
      ) {
        throw new AppError(401, "Unauthorized access!!");
      }

      if (roles.length && !roles.includes(decode.role)) {
        throw new AppError(403, "Forbidden!!");
      }

      req.user = {
        id: decode.id,
        role: decode.role,
      };

      next();
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        return next(new AppError(401, "Unauthorized access!!"));
      }

      next(error);
    }
  };
};

export default auth;