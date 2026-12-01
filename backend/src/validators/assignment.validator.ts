
import { z } from "zod";

export const createAssignmentSchema = z.object({
  skillId: z.string().uuid(),
  title: z.string().min(3).max(150),
  description: z.string().min(10).max(2000),
  instructions: z.string().max(5000).optional(),
  deadline: z.string().datetime().optional(),
});

export const submitAssignmentSchema = z.object({
  repositoryUrl: z.string().url().optional(),
  projectUrl: z.string().url().optional(),
  explanation: z.string().max(2000).optional(),
}).refine(
  (data) => data.repositoryUrl || data.projectUrl,
  { message: "Provide at least a repository URL or project URL" }
);

export const reviewSubmissionSchema = z.object({
  status: z.enum(["APPROVED", "REVISION_REQUESTED", "REJECTED"]),
  feedback: z.string().min(3).max(2000),
});
