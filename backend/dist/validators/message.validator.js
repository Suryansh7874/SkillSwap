"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.conversationParamsSchema = void 0;
const zod_1 = require("zod");
exports.conversationParamsSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid("Invalid user ID"),
});
