
import { z } from "zod";

export const createGroupSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().min(10).max(1000),
  category: z.string().max(100).optional(),
});

export const updateGroupSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  description: z.string().min(10).max(1000).optional(),
  category: z.string().max(100).optional(),
});

export const reviewMembershipSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED"]),
});
