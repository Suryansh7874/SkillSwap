"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateProfileSchema = void 0;
const zod_1 = require("zod");
exports.updateProfileSchema = zod_1.z
    .object({
    name: zod_1.z.string().trim().min(2).max(50).optional(),
    college: zod_1.z.string().trim().max(100).optional(),
    department: zod_1.z.string().trim().max(100).optional(),
    bio: zod_1.z.string().trim().max(500).optional(),
    profilePicture: zod_1.z.string().url().nullable().optional(),
})
    .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
});
