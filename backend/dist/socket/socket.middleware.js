"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateSocket = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = __importDefault(require("../config/database"));
const authenticateSocket = async (socket, next) => {
    try {
        // 1. Validate JWT secret
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            console.error("JWT_SECRET is not configured");
            return next(new Error("Server authentication configuration error"));
        }
        // 2. Get token from socket handshake
        const token = socket.handshake.auth?.token;
        if (typeof token !== "string" || !token.trim()) {
            return next(new Error("Authentication token missing"));
        }
        // 3. Verify JWT signature and expiration
        const decoded = jsonwebtoken_1.default.verify(token, secret);
        // 4. Validate decoded payload structure
        if (typeof decoded !== "object" ||
            decoded === null ||
            typeof decoded.userId !== "string" ||
            !decoded.userId ||
            typeof decoded.tokenVersion !== "number" ||
            !Number.isInteger(decoded.tokenVersion)) {
            return next(new Error("Invalid authentication token payload"));
        }
        const payload = {
            userId: decoded.userId,
            tokenVersion: decoded.tokenVersion,
        };
        // 5. Verify user against database
        const user = await database_1.default.user.findUnique({
            where: { userId: payload.userId },
            select: {
                userId: true,
                accountStatus: true,
                tokenVersion: true,
            },
        });
        if (!user || user.accountStatus !== "ACTIVE") {
            return next(new Error("Unauthorized user"));
        }
        // 6. Check whether token has been invalidated
        if (user.tokenVersion !== payload.tokenVersion) {
            return next(new Error("Session expired. Please login again."));
        }
        // 7. Set trusted identity from database
        socket.data.userId = user.userId;
        // 8. Allow connection
        next();
    }
    catch (error) {
        next(new Error("Invalid or expired token"));
    }
};
exports.authenticateSocket = authenticateSocket;
