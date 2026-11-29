import { z } from "zod";

export const connectionParamsSchema = z.object({
  receiverId: z.string().uuid("Invalid receiver ID"),
});