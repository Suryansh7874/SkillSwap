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
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error("Authentication token missing"));
        }
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        const user = await database_1.default.user.findUnique({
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
    }
    catch (error) {
        next(new Error("Invalid or expired token"));
    }
};
exports.authenticateSocket = authenticateSocket;
