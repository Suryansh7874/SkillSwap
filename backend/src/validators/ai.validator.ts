import { z } from "zod";

export const smartMatchesQuerySchema = z.object({
  type: z.enum(["ALL", "MUTUAL"]).default("ALL"),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  excludeConnected: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export const generateRoadmapSchema = z.object({
  skillName: z.string().trim().min(2).max(80),
  currentLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
  targetLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("INTERMEDIATE"),
  goal: z.string().trim().max(300).optional(),
  weeklyHours: z.coerce.number().int().min(1).max(40).default(5),
  targetWeeks: z.coerce.number().int().min(1).max(24).default(6),
});

export const saveRoadmapSchema = z.object({
  skillName: z.string().trim().min(2).max(80),
  category: z.string().trim().max(60).optional(),
  learningGoal: z.string().trim().min(3).max(500),
  currentLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
  targetLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("INTERMEDIATE"),
  estimatedWeeks: z.coerce.number().int().min(1).max(52).optional(),
  milestones: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(150),
        description: z.string().trim().max(500).optional(),
      })
    )
    .min(1)
    .max(20),
});
