"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reviewMembershipSchema = exports.updateGroupSchema = exports.createGroupSchema = void 0;
const zod_1 = require("zod");
exports.createGroupSchema = zod_1.z.object({
    name: zod_1.z.string().min(3).max(100),
    description: zod_1.z.string().min(10).max(1000),
    category: zod_1.z.string().max(100).optional(),
});
exports.updateGroupSchema = zod_1.z.object({
    name: zod_1.z.string().min(3).max(100).optional(),
    description: zod_1.z.string().min(10).max(1000).optional(),
    category: zod_1.z.string().max(100).optional(),
});
exports.reviewMembershipSchema = zod_1.z.object({
    status: zod_1.z.enum(["ACCEPTED", "REJECTED"]),
});
