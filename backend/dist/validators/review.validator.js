"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reviewSessionParamsSchema = exports.reviewUserParamsSchema = exports.createReviewSchema = void 0;
const zod_1 = require("zod");
exports.createReviewSchema = zod_1.z.object({
    sessionId: zod_1.z.string().uuid(),
    revieweeId: zod_1.z.string().uuid(),
    rating: zod_1.z.number().int().min(1).max(5),
    feedback: zod_1.z.string().trim().max(1000).optional(),
});
exports.reviewUserParamsSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid(),
});
exports.reviewSessionParamsSchema = zod_1.z.object({
    sessionId: zod_1.z.string().uuid(),
});
