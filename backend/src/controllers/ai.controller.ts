import { Request, Response } from "express";
import { ZodError } from "zod";
import { getAIProviderStatus } from "../services/ai/aiProvider";
import { getSmartSkillMatchesService } from "../services/matching.service";
import { getPersonalizedRecommendationsService } from "../services/ai/recommendations.service";
import {
  generateLearningRoadmapService,
  saveGeneratedRoadmapService,
  toggleRoadmapMilestoneService,
} from "../services/ai/roadmap.service";
import { getSmartSessionRecommendationsService } from "../services/ai/sessionRecommendations.service";
import {
  generateRoadmapSchema,
  saveRoadmapSchema,
  smartMatchesQuerySchema,
} from "../validators/ai.validator";

function handleAIError(res: Response, error: unknown, context: string) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Invalid request parameters",
      errors: error.issues,
    });
  }

  const message =
    error instanceof Error ? error.message : "Something went wrong";

  if (message === "User not found" || message === "Milestone not found") {
    return res.status(404).json({
      success: false,
      message,
    });
  }

  console.error(`${context} error:`, error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

export async function getAIStatus(_req: Request, res: Response) {
  return res.status(200).json({
    success: true,
    data: getAIProviderStatus(),
  });
}

export async function getSmartMatches(req: Request, res: Response) {
  try {
    const query = smartMatchesQuerySchema.parse(req.query);
    const data = await getSmartSkillMatchesService(req.user!.userId, {
      type: query.type,
      limit: query.limit,
      excludeConnected: query.excludeConnected,
    });

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    return handleAIError(res, error, "Smart skill matching");
  }
}

export async function getPersonalizedRecommendations(
  req: Request,
  res: Response
) {
  try {
    const data = await getPersonalizedRecommendationsService(req.user!.userId);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleAIError(res, error, "Personalized recommendations");
  }
}

export async function generateRoadmap(req: Request, res: Response) {
  try {
    const input = generateRoadmapSchema.parse(req.body);
    const data = await generateLearningRoadmapService(req.user!.userId, input);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleAIError(res, error, "Roadmap generation");
  }
}

export async function saveRoadmap(req: Request, res: Response) {
  try {
    const input = saveRoadmapSchema.parse(req.body);
    const data = await saveGeneratedRoadmapService(req.user!.userId, input);
    return res.status(201).json({
      success: true,
      message: "Learning roadmap saved to your tracker",
      data,
    });
  } catch (error) {
    return handleAIError(res, error, "Roadmap save");
  }
}

export async function toggleRoadmapMilestone(req: Request, res: Response) {
  try {
    const rawId = req.params.milestoneId;
    const milestoneId = Array.isArray(rawId) ? rawId[0] : rawId;
    const data = await toggleRoadmapMilestoneService(
      req.user!.userId,
      milestoneId
    );
    return res.status(200).json({
      success: true,
      message: "Milestone updated",
      data,
    });
  } catch (error) {
    return handleAIError(res, error, "Toggle roadmap milestone");
  }
}

export async function getSmartSessionRecommendations(
  req: Request,
  res: Response
) {
  try {
    const data = await getSmartSessionRecommendationsService(req.user!.userId);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleAIError(res, error, "Smart session recommendations");
  }
}
