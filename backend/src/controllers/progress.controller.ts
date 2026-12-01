
import { Request, Response } from "express";
import {
  createProgressService,
  getMyProgressService,
  getProgressByIdService,
  updateProgressService,
  deleteProgressService,
  addMilestoneService,
  updateMilestoneService,
  getProgressHistoryService,
} from "../services/progress.service";

import {
  createProgressSchema,
  updateProgressSchema,
  createMilestoneSchema,
} from "../validators/progress.validator";
function getParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong";

  const notFound = [
    "Progress not found",
    "Milestone not found",
    "Skill not found",
  ].includes(message);

  const conflict = [
    "Progress already exists for this skill",
    "Milestone is already completed",
  ].includes(message);

  return res.status(notFound ? 404 : conflict ? 409 : 400).json({
    success: false,
    message,
  });
}

export async function createProgress(req: Request, res: Response) {
  try {
    const data = createProgressSchema.parse(req.body);
    const result = await createProgressService(req.user!.userId, data);

    return res.status(201).json({
      success: true,
      message: "Learning goal created",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getMyProgress(req: Request, res: Response) {
  try {
    const data = await getMyProgressService(req.user!.userId);
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getProgressById(req: Request, res: Response) {
  try {
    const data = await getProgressByIdService(
      req.user!.userId,
      getParam(req.params.progressId)
    );

    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateProgress(req: Request, res: Response) {
  try {
    const data = updateProgressSchema.parse(req.body);

    const result = await updateProgressService(
      req.user!.userId,
      getParam(req.params.progressId),
      data
    );

    return res.json({
      success: true,
      message: "Progress updated",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function deleteProgress(req: Request, res: Response) {
  try {
    const data = await deleteProgressService(
      req.user!.userId,
      getParam(req.params.progressId)
    );

    return res.json({ success: true, ...data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function addMilestone(req: Request, res: Response) {
  try {
    const data = createMilestoneSchema.parse(req.body);

    const result = await addMilestoneService(
      req.user!.userId,
      getParam(req.params.progressId),
      data
    );

    return res.status(201).json({
      success: true,
      message: "Milestone added",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateMilestone(req: Request, res: Response) {
  try {
    const result = await updateMilestoneService(
      req.user!.userId,
      getParam(req.params.milestoneId)
    );

    return res.json({
      success: true,
      message: "Milestone completed",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getProgressHistory(req: Request, res: Response) {
  try {
    const data = await getProgressHistoryService(
      req.user!.userId,
      getParam(req.params.progressId)
    );

    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}
