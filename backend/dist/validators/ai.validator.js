"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveRoadmapSchema = exports.generateRoadmapSchema = exports.smartMatchesQuerySchema = void 0;
const zod_1 = require("zod");
exports.smartMatchesQuerySchema = zod_1.z.object({
    type: zod_1.z.enum(["ALL", "MUTUAL"]).default("ALL"),
    limit: zod_1.z.coerce.number().int().min(1).max(50).optional(),
    excludeConnected: zod_1.z
        .enum(["true", "false"])
        .optional()
        .transform((v) => v === "true"),
});
exports.generateRoadmapSchema = zod_1.z.object({
    skillName: zod_1.z.string().trim().min(2).max(80),
    currentLevel: zod_1.z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
    targetLevel: zod_1.z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("INTERMEDIATE"),
    goal: zod_1.z.string().trim().max(300).optional(),
    weeklyHours: zod_1.z.coerce.number().int().min(1).max(40).default(5),
    targetWeeks: zod_1.z.coerce.number().int().min(1).max(24).default(6),
});
exports.saveRoadmapSchema = zod_1.z.object({
    skillName: zod_1.z.string().trim().min(2).max(80),
    category: zod_1.z.string().trim().max(60).optional(),
    learningGoal: zod_1.z.string().trim().min(3).max(500),
    currentLevel: zod_1.z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
    targetLevel: zod_1.z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("INTERMEDIATE"),
    estimatedWeeks: zod_1.z.coerce.number().int().min(1).max(52).optional(),
    milestones: zod_1.z
        .array(zod_1.z.object({
        title: zod_1.z.string().trim().min(2).max(150),
        description: zod_1.z.string().trim().max(500).optional(),
    }))
        .min(1)
        .max(20),
});
