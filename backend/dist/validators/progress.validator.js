"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMilestoneSchema = exports.updateProgressSchema = exports.createProgressSchema = void 0;
const zod_1 = require("zod");
exports.createProgressSchema = zod_1.z.object({
    skillId: zod_1.z.string().uuid(),
    learningGoal: zod_1.z.string().min(5).max(500),
    currentLevel: zod_1.z.enum([
        "BEGINNER",
        "INTERMEDIATE",
        "ADVANCED",
    ]).optional(),
    targetLevel: zod_1.z.enum([
        "BEGINNER",
        "INTERMEDIATE",
        "ADVANCED",
    ]).optional(),
    targetDate: zod_1.z.string().datetime().optional(),
});
exports.updateProgressSchema = zod_1.z.object({
    learningGoal: zod_1.z.string().min(5).max(500).optional(),
    currentLevel: zod_1.z.enum([
        "BEGINNER",
        "INTERMEDIATE",
        "ADVANCED",
    ]).optional(),
    targetLevel: zod_1.z.enum([
        "BEGINNER",
        "INTERMEDIATE",
        "ADVANCED",
    ]).optional(),
    progressPercentage: zod_1.z.number().int().min(0).max(100).optional(),
    targetDate: zod_1.z.string().datetime().nullable().optional(),
    note: zod_1.z.string().max(500).optional(),
});
exports.createMilestoneSchema = zod_1.z.object({
    title: zod_1.z.string().min(2).max(150),
    description: zod_1.z.string().max(500).optional(),
});
