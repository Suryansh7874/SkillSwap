import { Socket } from "socket.io";
import jwt from "jsonwebtoken";
import prisma from "../config/database";

interface JwtPayload {
  userId: string;
  tokenVersion: number;
}

export const authenticateSocket = async (
  socket: Socket,
  next: (err?: Error) => void
) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication token missing"));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { userId: decoded.userId },
      select: {
        userId: true,
        accountStatus: true,
        tokenVersion: true,
      },
    });

    if (!user || user.accountStatus !== "ACTIVE") {
      return next(new Error("Unauthorized user"));
    }
    if (user.tokenVersion !== decoded.tokenVersion) {
  return next(new Error("Session expired. Please login again."));
}

    socket.data.userId = user.userId;

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
};