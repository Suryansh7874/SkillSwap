
import { Request, Response } from "express";
import { matchingQuerySchema } from "../validators/matching.validator";
import { getSkillMatchesService } from "../services/matching.service";

export async function getSkillMatches(req: Request, res: Response) {
  try {
    const query = matchingQuerySchema.parse(req.query);

    const data = await getSkillMatchesService(
      req.user!.userId,
      query.type
    );

    return res.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    return res.status(
      message === "User not found" ? 404 : 400
    ).json({
      success: false,
      message,
    });
  }
}
