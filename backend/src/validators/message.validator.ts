import { z } from "zod";

export const conversationParamsSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
});