"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoverUsersQuerySchema = void 0;
const zod_1 = require("zod");
exports.discoverUsersQuerySchema = zod_1.z.object({
    search: zod_1.z.string().trim().optional(),
    college: zod_1.z.string().trim().optional(),
    department: zod_1.z.string().trim().optional(),
    skill: zod_1.z.string().trim().optional(),
    skillType: zod_1.z.enum(["TEACH", "LEARN"]).optional(),
    proficiency: zod_1.z
        .enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"])
        .optional(),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(10),
});
