"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = __importDefault(require("../config/database"));
const promoteAdmin = async () => {
    const email = process.env.ADMIN_EMAIL;
    if (!email) {
        throw new Error("ADMIN_EMAIL environment variable is missing");
    }
    const user = await database_1.default.user.findUnique({
        where: {
            email,
        },
        select: {
            userId: true,
            name: true,
            email: true,
            role: true,
        },
    });
    if (!user) {
        throw new Error("User not found. Register this account first.");
    }
    if (user.role === "ADMIN") {
        console.log("This user is already an ADMIN.");
        return;
    }
    const updatedUser = await database_1.default.user.update({
        where: {
            userId: user.userId,
        },
        data: {
            role: "ADMIN",
        },
        select: {
            userId: true,
            name: true,
            email: true,
            role: true,
        },
    });
    console.log("Admin promotion successful:");
    console.log(updatedUser);
};
promoteAdmin()
    .catch((error) => {
    console.error("Admin promotion failed:", error);
    process.exitCode = 1;
})
    .finally(async () => {
    await database_1.default.$disconnect();
});
