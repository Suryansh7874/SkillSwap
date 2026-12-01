
import { z } from "zod";

const timeIsValid = (value: string) =>
  !Number.isNaN(Date.parse(value));

export const createSessionSchema = z.object({
  receiverId: z.string().uuid(),
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().max(1000).optional(),
  scheduledAt: z.string().refine(timeIsValid, "Invalid date"),
  durationMinutes: z.number().int().min(15).max(240),
  mode: z.enum(["ONLINE", "OFFLINE"]).default("ONLINE"),
  meetingLink: z.string().url().optional(),
  location: z.string().trim().max(300).optional(),
}).refine(
  (data) => data.mode !== "ONLINE" || !!data.meetingLink,
  { message: "Meeting link is required for online sessions", path: ["meetingLink"] }
).refine(
  (data) => data.mode !== "OFFLINE" || !!data.location,
  { message: "Location is required for offline sessions", path: ["location"] }
);

export const rescheduleSessionSchema = z.object({
  scheduledAt: z.string().refine(timeIsValid, "Invalid date"),
  durationMinutes: z.number().int().min(15).max(240).optional(),
});

export const attendanceSchema = z.object({
  status: z.enum(["PRESENT", "ABSENT"]),
});

export const sessionIdSchema = z.object({
  sessionId: z.string().uuid(),
});

export const sessionParticipantParamsSchema = z.object({
  sessionId: z.string().uuid(),
  userId: z.string().uuid(),
});
