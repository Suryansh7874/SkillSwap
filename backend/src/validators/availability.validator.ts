import { z } from "zod";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DAYS_OF_WEEK = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
] as const;

export const createAvailabilitySchema = z
  .object({
    dayOfWeek: z.enum(DAYS_OF_WEEK),
    startTime: z.string().regex(timePattern, "Start time must be in HH:MM format"),
    endTime: z.string().regex(timePattern, "End time must be in HH:MM format"),
  })
  .refine((data) => data.startTime < data.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export const availabilityIdSchema = z.object({
  availabilityId: z.string().uuid(),
});

export const availabilityUserIdSchema = z.object({
  userId: z.string().uuid(),
});
