
import { Request, Response } from "express";

import {
  createAssignmentSchema,
  submitAssignmentSchema,
  reviewSubmissionSchema,
} from "../validators/assignment.validator";

import {
  createAssignmentService,
  getAssignmentsCreatedService,
  getAssignmentByIdService,
  closeAssignmentService,
  submitAssignmentService,
  getMySubmissionsService,
  getAssignmentSubmissionsService,
  reviewSubmissionService,
} from "../services/assignment.service";

function getParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong";

  const notFound = [
    "Skill not found",
    "Assignment not found",
    "Submission not found",
  ].includes(message);

  const forbidden = [
    "Only the creator can close this assignment",
    "Only the creator can view these submissions",
    "Only the assignment creator can review submissions",
  ].includes(message);

  const conflict = [
    "You cannot submit your own assignment",
    "This assignment is closed",
    "Submission deadline has passed",
    "You have already submitted this assignment and cannot resubmit",
    "This submission has already been reviewed",
  ].includes(message);

  return res.status(
    notFound ? 404 : forbidden ? 403 : conflict ? 409 : 400
  ).json({
    success: false,
    message,
  });
}

export async function createAssignment(req: Request, res: Response) {
  try {
    const data = createAssignmentSchema.parse(req.body);

    const result = await createAssignmentService(
      req.user!.userId,
      data
    );

    return res.status(201).json({
      success: true,
      message: "Assignment created successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getAssignmentsCreated(req: Request, res: Response) {
  try {
    const data = await getAssignmentsCreatedService(req.user!.userId);
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getAssignmentById(req: Request, res: Response) {
  try {
    const data = await getAssignmentByIdService(
      getParam(req.params.assignmentId)
    );

    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function closeAssignment(req: Request, res: Response) {
  try {
    const data = await closeAssignmentService(
      req.user!.userId,
      getParam(req.params.assignmentId)
    );

    return res.json({
      success: true,
      message: "Assignment closed",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function submitAssignment(req: Request, res: Response) {
  try {
    const data = submitAssignmentSchema.parse(req.body);

    const result = await submitAssignmentService(
      req.user!.userId,
      getParam(req.params.assignmentId),
      data
    );

    return res.status(201).json({
      success: true,
      message: "Assignment submitted successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getMySubmissions(req: Request, res: Response) {
  try {
    const data = await getMySubmissionsService(req.user!.userId);
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getAssignmentSubmissions(
  req: Request,
  res: Response
) {
  try {
    const data = await getAssignmentSubmissionsService(
      req.user!.userId,
      getParam(req.params.assignmentId)
    );

    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function reviewSubmission(req: Request, res: Response) {
  try {
    const data = reviewSubmissionSchema.parse(req.body);

    const result = await reviewSubmissionService(
      req.user!.userId,
      getParam(req.params.submissionId),
      data
    );

    return res.json({
      success: true,
      message: "Submission reviewed successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}
