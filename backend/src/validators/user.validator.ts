import { z } from "zod";

export const discoverUsersQuerySchema = z.object({
  search: z.string().trim().optional(),

  college: z.string().trim().optional(),

  department: z.string().trim().optional(),

  skill: z.string().trim().optional(),

  skillType: z.enum(["TEACH", "LEARN"]).optional(),

  proficiency: z
    .enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"])
    .optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(10),
});