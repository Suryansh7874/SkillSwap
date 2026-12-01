
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../config/database";

interface JwtPayload {
  userId: string;
  tokenVersion: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: "STUDENT" | "ADMIN";
      };
    }
  }
}

export const authenticateUser = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // 1. Check Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication token missing",
      });
      return;
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Authentication token missing",
      });
      return;
    }

    // 2. Check JWT secret
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      console.error("JWT_SECRET is not configured");

      res.status(500).json({
        success: false,
        message: "Server authentication configuration error",
      });
      return;
    }

    // 3. Verify JWT signature and expiry
    const decoded = jwt.verify(token, secret);

    // 4. Validate payload structure
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.userId !== "string" ||
      !decoded.userId ||
      typeof decoded.tokenVersion !== "number" ||
      !Number.isInteger(decoded.tokenVersion)
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token payload",
      });
      return;
    }

    const payload: JwtPayload = {
      userId: decoded.userId,
      tokenVersion: decoded.tokenVersion,
    };

    // 5. Verify user against database
    const user = await prisma.user.findUnique({
      where: { userId: payload.userId },
      select: {
        userId: true,
        tokenVersion: true,
        accountStatus: true,
        role: true,
      },
    });

    if (!user || user.accountStatus !== "ACTIVE") {
      res.status(401).json({
        success: false,
        message: "Unauthorized user",
      });
      return;
    }

    // 6. Check token version
    if (user.tokenVersion !== payload.tokenVersion) {
      res.status(401).json({
        success: false,
        message: "Session expired. Please login again.",
      });
      return;
    }

    // 7. Attach authenticated identity
    req.user = {
      userId: user.userId,
      role: user.role,
    };

    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token",
    });
  }
};
export const requireRole = (
  ...allowedRoles: Array<"STUDENT" | "ADMIN">
) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    // Authentication check
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    // Authorization check
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action",
      });
      return;
    }

    next();
  };
};