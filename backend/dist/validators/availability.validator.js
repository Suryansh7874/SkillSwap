"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.availabilityUserIdSchema = exports.availabilityIdSchema = exports.createAvailabilitySchema = exports.DAYS_OF_WEEK = void 0;
const zod_1 = require("zod");
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
exports.DAYS_OF_WEEK = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
];
exports.createAvailabilitySchema = zod_1.z
    .object({
    dayOfWeek: zod_1.z.enum(exports.DAYS_OF_WEEK),
    startTime: zod_1.z.string().regex(timePattern, "Start time must be in HH:MM format"),
    endTime: zod_1.z.string().regex(timePattern, "End time must be in HH:MM format"),
})
    .refine((data) => data.startTime < data.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
});
exports.availabilityIdSchema = zod_1.z.object({
    availabilityId: zod_1.z.string().uuid(),
});
exports.availabilityUserIdSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid(),
});
