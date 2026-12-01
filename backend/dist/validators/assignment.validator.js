"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reviewSubmissionSchema = exports.submitAssignmentSchema = exports.createAssignmentSchema = void 0;
const zod_1 = require("zod");
exports.createAssignmentSchema = zod_1.z.object({
    skillId: zod_1.z.string().uuid(),
    title: zod_1.z.string().min(3).max(150),
    description: zod_1.z.string().min(10).max(2000),
    instructions: zod_1.z.string().max(5000).optional(),
    deadline: zod_1.z.string().datetime().optional(),
});
exports.submitAssignmentSchema = zod_1.z.object({
    repositoryUrl: zod_1.z.string().url().optional(),
    projectUrl: zod_1.z.string().url().optional(),
    explanation: zod_1.z.string().max(2000).optional(),
}).refine((data) => data.repositoryUrl || data.projectUrl, { message: "Provide at least a repository URL or project URL" });
exports.reviewSubmissionSchema = zod_1.z.object({
    status: zod_1.z.enum(["APPROVED", "REVISION_REQUESTED", "REJECTED"]),
    feedback: zod_1.z.string().min(3).max(2000),
});
