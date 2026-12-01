"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginUserService = exports.registerUserService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = __importDefault(require("../config/database"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const registerUserService = async (userData) => {
    const { name, email, password, college, department } = userData;
    // Step 1: Check whether the email already exists
    const existingUser = await database_1.default.user.findUnique({
        where: {
            email: email,
        },
    });
    if (existingUser) {
        throw new Error("Email is already registered");
    }
    // Step 2: Hash the password
    const passwordHash = await bcryptjs_1.default.hash(password, 10);
    // Step 3: Create the user in PostgreSQL
    const newUser = await database_1.default.user.create({
        data: {
            name,
            email,
            passwordHash,
            college,
            department,
            role: "STUDENT", // Default role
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
    // Step 4: Return the newly created user
    return newUser;
};
exports.registerUserService = registerUserService;
// Login service
const loginUserService = async (email, password) => {
    // 1. Find user
    const user = await database_1.default.user.findUnique({
        where: { email },
    });
    if (!user) {
        throw new Error("Invalid email or password");
    }
    // 2. Check account status
    if (user.accountStatus !== "ACTIVE") {
        throw new Error("Account is not active");
    }
    // 3. Compare password
    const isPasswordValid = await bcryptjs_1.default.compare(password, user.passwordHash);
    if (!isPasswordValid) {
        throw new Error("Invalid email or password");
    }
    // 4. Generate JWT
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }
    const token = jsonwebtoken_1.default.sign({
        userId: user.userId,
        tokenVersion: user.tokenVersion,
    }, secret, { expiresIn: "1d" });
    // 5. Return safe user data and token
    const { passwordHash, tokenVersion, ...safeUser } = user;
    return {
        user: safeUser,
        token,
    };
};
exports.loginUserService = loginUserService;
