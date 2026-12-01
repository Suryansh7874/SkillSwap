
import { z } from "zod";

export const matchingQuerySchema = z.object({
  type: z.enum(["ALL", "MUTUAL"]).default("ALL"),
});
