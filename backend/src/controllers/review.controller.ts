
import { Request, Response } from "express";

import {
  createReviewSchema,
  reviewUserParamsSchema,
  reviewSessionParamsSchema,
} from "../validators/review.validator";

import {
  createReviewService,
  getUserReviewsService,
  getSessionReviewsService,
  getMyReviewsService,
} from "../services/review.service";

export async function createReview(req: Request, res: Response) {
  const parsed = createReviewSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.flatten(),
    });
  }

  try {
    const data = await createReviewService(
      req.user!.userId,
      parsed.data
    );

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      data,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal server error";

    const status = message.includes("already reviewed") ? 409
      : message.includes("not found") ? 404
      : message.includes("Both") || message.includes("Only") ||
        message.includes("cannot review") ? 400
      : 500;

    return res.status(status).json({
      success: false,
      message,
    });
  }
}

export async function getUserReviews(req: Request, res: Response) {
  const parsed = reviewUserParamsSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid user ID",
    });
  }

  try {
    const data = await getUserReviewsService(parsed.data.userId);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch user reviews",
    });
  }
}

export async function getSessionReviews(req: Request, res: Response) {
  const parsed = reviewSessionParamsSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid session ID",
    });
  }

  try {
    const data = await getSessionReviewsService(parsed.data.sessionId);

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch session reviews",
    });
  }
}

export async function getMyReviews(req: Request, res: Response) {
  try {
    const data = await getMyReviewsService(req.user!.userId);

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch your reviews",
    });
  }
}
