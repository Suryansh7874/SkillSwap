import { z } from "zod";

export const conversationParamsSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
});

export const uploadMessageParamsSchema = z.object({
  receiverId: z.string().uuid("Invalid receiver ID"),
});

export const fileParamsSchema = z.object({
  fileName: z
    .string()
    .regex(/^[0-9a-f-]{36}(\.[a-z0-9]{1,10})?$/i, "Invalid file name"),
});
