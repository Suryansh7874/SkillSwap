"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
exports.registerSchema = zod_1.z.object({
    name: zod_1.z
        .string()
        .trim()
        .min(2, "Name must contain at least 2 characters"),
    email: zod_1.z
        .string()
        .trim()
        .email("Please enter a valid email")
        .toLowerCase(),
    password: zod_1.z
        .string()
        .min(8, "Password must contain at least 8 characters"),
    college: zod_1.z
        .string()
        .trim()
        .optional(),
    department: zod_1.z
        .string()
        .trim()
        .optional(),
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email("Invalid email"),
    password: zod_1.z.string().min(1, "Password is required"),
});
