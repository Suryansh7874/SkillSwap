"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.endorseSkillSchema = exports.reviewVerificationSchema = exports.createVerificationSchema = void 0;
const zod_1 = require("zod");
exports.createVerificationSchema = zod_1.z.object({
    skillId: zod_1.z.string().uuid(),
    evidenceType: zod_1.z.enum([
        "GITHUB_PROJECT",
        "LIVE_DEMO",
        "PRACTICAL_ASSESSMENT",
        "CERTIFICATE",
        "OTHER",
    ]),
    evidenceUrl: zod_1.z.string().url().optional(),
    description: zod_1.z.string().min(20).max(2000),
});
exports.reviewVerificationSchema = zod_1.z.object({
    status: zod_1.z.enum([
        "APPROVED",
        "REJECTED",
        "REVISION_REQUESTED",
    ]),
    reviewerNote: zod_1.z.string().min(3).max(2000),
});
exports.endorseSkillSchema = zod_1.z.object({
    receiverId: zod_1.z.string().uuid(),
    skillId: zod_1.z.string().uuid(),
    message: zod_1.z.string().max(500).optional(),
});
