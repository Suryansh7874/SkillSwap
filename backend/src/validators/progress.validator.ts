import { z } from "zod";

export const createProgressSchema = z.object({
  skillId: z.string().uuid(),
  learningGoal: z.string().min(5).max(500),
  currentLevel: z.enum([
    "BEGINNER",
    "INTERMEDIATE",
    "ADVANCED",
  ]).optional(),
  targetLevel: z.enum([
    "BEGINNER",
    "INTERMEDIATE",
    "ADVANCED",
  ]).optional(),
  targetDate: z.string().datetime().optional(),
});

export const updateProgressSchema = z.object({
  learningGoal: z.string().min(5).max(500).optional(),
  currentLevel: z.enum([
    "BEGINNER",
    "INTERMEDIATE",
    "ADVANCED",
  ]).optional(),
  targetLevel: z.enum([
    "BEGINNER",
    "INTERMEDIATE",
    "ADVANCED",
  ]).optional(),
  progressPercentage: z.number().int().min(0).max(100).optional(),
  targetDate: z.string().datetime().nullable().optional(),
  note: z.string().max(500).optional(),
});

export const createMilestoneSchema = z.object({
  title: z.string().min(2).max(150),
  description: z.string().max(500).optional(),
});