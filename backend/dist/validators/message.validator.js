"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileParamsSchema = exports.uploadMessageParamsSchema = exports.conversationParamsSchema = void 0;
const zod_1 = require("zod");
exports.conversationParamsSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid("Invalid user ID"),
});
exports.uploadMessageParamsSchema = zod_1.z.object({
    receiverId: zod_1.z.string().uuid("Invalid receiver ID"),
});
exports.fileParamsSchema = zod_1.z.object({
    fileName: zod_1.z
        .string()
        .regex(/^[0-9a-f-]{36}(\.[a-z0-9]{1,10})?$/i, "Invalid file name"),
});
