"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logoutUser = exports.getCurrentUser = exports.loginUser = exports.registerUser = void 0;
const auth_service_1 = require("../services/auth.service");
const auth_service_2 = require("../services/auth.service");
const database_1 = __importDefault(require("../config/database"));
const registerUser = async (req, res) => {
    try {
        const newUser = await (0, auth_service_1.registerUserService)(req.body);
        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: newUser,
        });
    }
    catch (error) {
        console.error("Registration error:", error);
        if (error instanceof Error &&
            error.message === "Email is already registered") {
            res.status(409).json({
                success: false,
                message: error.message,
            });
            return;
        }
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.registerUser = registerUser;
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await (0, auth_service_2.loginUserService)(email, password);
        res.status(200).json({
            success: true,
            message: "Login successful",
            data: result,
        });
    }
    catch (error) {
        if (error instanceof Error) {
            if (error.message === "Invalid email or password" ||
                error.message === "Account is not active") {
                res.status(401).json({
                    success: false,
                    message: error.message,
                });
                return;
            }
        }
        console.error("Login error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.loginUser = loginUser;
const getCurrentUser = async (req, res) => {
    try {
        const user = await database_1.default.user.findUnique({
            where: {
                userId: req.user.userId,
            },
            select: {
                userId: true,
                name: true,
                email: true,
                college: true,
                department: true,
                bio: true,
                profilePicture: true,
                createdAt: true,
                accountStatus: true,
                role: true,
            },
        });
        if (!user) {
            res.status(404).json({
                success: false,
                message: "User not found",
            });
            return;
        }
        res.status(200).json({
            success: true,
            data: user,
        });
    }
    catch (error) {
        console.error("Get current user error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getCurrentUser = getCurrentUser;
const logoutUser = async (req, res) => {
    try {
        await database_1.default.user.update({
            where: {
                userId: req.user.userId,
            },
            data: {
                tokenVersion: {
                    increment: 1,
                },
            },
        });
        res.status(200).json({
            success: true,
            message: "Logged out successfully",
        });
    }
    catch (error) {
        console.error("Logout error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.logoutUser = logoutUser;
