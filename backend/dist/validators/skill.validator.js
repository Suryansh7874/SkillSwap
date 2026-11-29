"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoverSkillsQuerySchema = exports.addSkillSchema = void 0;
const zod_1 = require("zod");
exports.addSkillSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(50),
    category: zod_1.z.string().trim().optional(),
    skillType: zod_1.z.enum(["LEARN", "TEACH"]),
    proficiency: zod_1.z
        .enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"])
        .optional(),
});
exports.discoverSkillsQuerySchema = zod_1.z.object({
    search: zod_1.z.string().trim().optional(),
    category: zod_1.z.string().trim().optional(),
    skillType: zod_1.z.enum(["LEARN", "TEACH"]).optional(),
    proficiency: zod_1.z
        .enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"])
        .optional(),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(10),
});
