
import { Request, Response } from "express";
import { ZodError } from "zod";

import { matchingQuerySchema } from "../validators/matching.validator";
import { getSkillMatchesService } from "../services/matching.service";

export async function getSkillMatches(req: Request, res: Response) {
  try {
    // Validate query parameters.
    const query = matchingQuerySchema.parse(req.query);

    // Get matches for the authenticated user.
    const data = await getSkillMatchesService(
      req.user!.userId,
      query.type
    );

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });

  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: error.issues,
      });
    }

    const message =
      error instanceof Error ? error.message : "Something went wrong";

    if (message === "User not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    console.error("Skill matching error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}
