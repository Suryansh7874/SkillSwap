import { z } from "zod";

const isHttpUrl = (value: string) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(50).optional(),
    college: z.string().trim().max(100).optional(),
    department: z.string().trim().max(100).optional(),
    bio: z.string().trim().max(500).optional(),
    profilePicture: z
      .string()
      .url()
      .refine(isHttpUrl, { message: "Profile picture must use http or https URL" })
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const profilePhotoFileParamsSchema = z.object({
  fileName: z
    .string()
    .regex(/^[a-f0-9-]+\.(png|jpe?g|webp|gif)$/i, "Invalid photo filename"),
});
