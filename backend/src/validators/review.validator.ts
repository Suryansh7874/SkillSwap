
import { z } from "zod";

export const createReviewSchema = z.object({
  sessionId: z.string().uuid(),
  revieweeId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  feedback: z.string().trim().max(1000).optional(),
});

export const reviewUserParamsSchema = z.object({
  userId: z.string().uuid(),
});

export const reviewSessionParamsSchema = z.object({
  sessionId: z.string().uuid(),
});
