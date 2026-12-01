
import { z } from "zod";

export const createVerificationSchema = z.object({
  skillId: z.string().uuid(),
  evidenceType: z.enum([
    "GITHUB_PROJECT",
    "LIVE_DEMO",
    "PRACTICAL_ASSESSMENT",
    "CERTIFICATE",
    "OTHER",
  ]),
  evidenceUrl: z.string().url().optional(),
  description: z.string().min(20).max(2000),
});

export const reviewVerificationSchema = z.object({
  status: z.enum([
    "APPROVED",
    "REJECTED",
    "REVISION_REQUESTED",
  ]),
  reviewerNote: z.string().min(3).max(2000),
});

export const endorseSkillSchema = z.object({
  receiverId: z.string().uuid(),
  skillId: z.string().uuid(),
  message: z.string().max(500).optional(),
});
