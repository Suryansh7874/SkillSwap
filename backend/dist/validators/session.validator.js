"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sessionParticipantParamsSchema = exports.sessionIdSchema = exports.attendanceSchema = exports.rescheduleSessionSchema = exports.createSessionSchema = void 0;
const zod_1 = require("zod");
const timeIsValid = (value) => !Number.isNaN(Date.parse(value));
exports.createSessionSchema = zod_1.z.object({
    receiverId: zod_1.z.string().uuid(),
    title: zod_1.z.string().trim().min(3).max(100),
    description: zod_1.z.string().trim().max(1000).optional(),
    scheduledAt: zod_1.z.string().refine(timeIsValid, "Invalid date"),
    durationMinutes: zod_1.z.number().int().min(15).max(240),
    mode: zod_1.z.enum(["ONLINE", "OFFLINE"]).default("ONLINE"),
    meetingLink: zod_1.z.string().url().optional(),
    location: zod_1.z.string().trim().max(300).optional(),
}).refine((data) => data.mode !== "ONLINE" || !!data.meetingLink, { message: "Meeting link is required for online sessions", path: ["meetingLink"] }).refine((data) => data.mode !== "OFFLINE" || !!data.location, { message: "Location is required for offline sessions", path: ["location"] });
exports.rescheduleSessionSchema = zod_1.z.object({
    scheduledAt: zod_1.z.string().refine(timeIsValid, "Invalid date"),
    durationMinutes: zod_1.z.number().int().min(15).max(240).optional(),
});
exports.attendanceSchema = zod_1.z.object({
    status: zod_1.z.enum(["PRESENT", "ABSENT"]),
});
exports.sessionIdSchema = zod_1.z.object({
    sessionId: zod_1.z.string().uuid(),
});
exports.sessionParticipantParamsSchema = zod_1.z.object({
    sessionId: zod_1.z.string().uuid(),
    userId: zod_1.z.string().uuid(),
});
