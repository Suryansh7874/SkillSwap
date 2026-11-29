"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateUser = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = __importDefault(require("../config/database"));
const authenticateUser = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith("Bearer ")) {
            res.status(401).json({
                success: false,
                message: "Authentication token missing",
            });
            return;
        }
        const token = authHeader.split(" ")[1];
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error("JWT_SECRET is not configured");
        }
        const decoded = jsonwebtoken_1.default.verify(token, secret);
        const user = await database_1.default.user.findUnique({
            where: { userId: decoded.userId },
            select: {
                tokenVersion: true,
                accountStatus: true,
            },
        });
        if (!user ||
            user.accountStatus !== "ACTIVE" ||
            user.tokenVersion !== decoded.tokenVersion) {
            res.status(401).json({
                success: false,
                message: "Session expired. Please login again.",
            });
            return;
        }
        req.user = { userId: decoded.userId };
        next();
    }
    catch (error) {
        res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token",
        });
    }
};
exports.authenticateUser = authenticateUser;
