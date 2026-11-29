"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectionParamsSchema = void 0;
const zod_1 = require("zod");
exports.connectionParamsSchema = zod_1.z.object({
    receiverId: zod_1.z.string().uuid("Invalid receiver ID"),
});
