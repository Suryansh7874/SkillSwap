"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchingQuerySchema = void 0;
const zod_1 = require("zod");
exports.matchingQuerySchema = zod_1.z.object({
    type: zod_1.z.enum(["ALL", "MUTUAL"]).default("ALL"),
});
