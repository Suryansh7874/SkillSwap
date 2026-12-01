
import { Request, Response } from "express";

import {
  createVerificationSchema,
  reviewVerificationSchema,
  endorseSkillSchema,
} from "../validators/verification.validator";

import {
  createVerificationService,
  getMyVerificationsService,
  getPendingVerificationsService,
  reviewVerificationService,
  endorseSkillService,
  getSkillEndorsementsService,
  getVerifiedSkillsService,
} from "../services/verification.service";

function getParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong";

  const notFound = [
    "Skill not found",
    "User not found",
    "Verification not found",
  ].includes(message);

  const forbidden = [
    "You cannot verify your own skill",
    "You cannot endorse yourself",
    "You must be connected to endorse this student",
    "Student has not added this skill to their profile",
  ].includes(message);

  const conflict = [
    "A pending or approved verification already exists",
    "Verification is not pending",
  ].includes(message);

  return res.status(
    notFound ? 404 : forbidden ? 403 : conflict ? 409 : 400
  ).json({ success: false, message });
}

export async function createVerification(req: Request, res: Response) {
  try {
    const data = createVerificationSchema.parse(req.body);
    const result = await createVerificationService(req.user!.userId, data);

    return res.status(201).json({
      success: true,
      message: "Verification request submitted",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getMyVerifications(req: Request, res: Response) {
  try {
    const data = await getMyVerificationsService(req.user!.userId);
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getPendingVerifications(req: Request, res: Response) {
  try {
    const data = await getPendingVerificationsService();
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function reviewVerification(req: Request, res: Response) {
  try {
    const data = reviewVerificationSchema.parse(req.body);

    const result = await reviewVerificationService(
      req.user!.userId,
      getParam(req.params.verificationId),
      data
    );

    return res.json({
      success: true,
      message: "Verification reviewed",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function endorseSkill(req: Request, res: Response) {
  try {
    const data = endorseSkillSchema.parse(req.body);
    const result = await endorseSkillService(req.user!.userId, data);

    return res.status(201).json({
      success: true,
      message: "Skill endorsed",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getSkillEndorsements(req: Request, res: Response) {
  try {
    const data = await getSkillEndorsementsService(
      getParam(req.params.userId),
      getParam(req.params.skillId)
    );

    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getVerifiedSkills(req: Request, res: Response) {
  try {
    const data = await getVerifiedSkillsService(
      getParam(req.params.userId)
    );

    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}
