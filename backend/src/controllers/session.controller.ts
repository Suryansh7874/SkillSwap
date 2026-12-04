
import { Request, Response } from "express";
import {
  createSessionSchema,
  rescheduleSessionSchema,
  attendanceSchema,
  sessionIdSchema,
  sessionParticipantParamsSchema,
} from "../validators/session.validator";

import {
  createSessionService,
  getMySessionsService,
  getSessionService,
  respondToInvitationService,
  rescheduleSessionService,
  cancelSessionService,
  completeSessionService,
  markAttendanceService,
} from "../services/session.service";

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Internal server error";

  const status = message.includes("not found")
    ? 404
    : message.includes("not authorized") || message.includes("access denied")
    ? 403
    : 400;

  return res.status(status).json({
    success: false,
    message,
  });
}

export async function createSession(req: Request, res: Response) {
  const parsed = createSessionSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.flatten(),
    });
  }

  try {
    
    const data = await createSessionService(req.user!.userId, parsed.data);

    return res.status(201).json({
      success: true,
      message: "Session invitation created",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getMySessions(req: Request, res: Response) {
  try {
    const data = await getMySessionsService(req.user!.userId);

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getSession(req: Request, res: Response) {
  const parsed = sessionIdSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid session ID" });
  }

  try {
    const data = await getSessionService(
      parsed.data.sessionId,
      req.user!.userId
    );

    return res.status(200).json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function acceptInvitation(req: Request, res: Response) {
  const parsed = sessionIdSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid session ID" });
  }

  try {
    const data = await respondToInvitationService(
      parsed.data.sessionId,
      req.user!.userId,
      "ACCEPTED"
    );

    return res.status(200).json({
      success: true,
      message: "Invitation accepted",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function rejectInvitation(req: Request, res: Response) {
  const parsed = sessionIdSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid session ID" });
  }

  try {
    const data = await respondToInvitationService(
      parsed.data.sessionId,
      req.user!.userId,
      "REJECTED"
    );

    return res.status(200).json({
      success: true,
      message: "Invitation rejected",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function rescheduleSession(req: Request, res: Response) {
  const params = sessionIdSchema.safeParse(req.params);
  const body = rescheduleSessionSchema.safeParse(req.body);

  if (!params.success || !body.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid session ID or rescheduling data",
    });
  }

  try {
    const data = await rescheduleSessionService(
      params.data.sessionId,
      req.user!.userId,
      body.data.scheduledAt,
      body.data.durationMinutes
    );

    return res.status(200).json({
      success: true,
      message: "Session rescheduled",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function cancelSession(req: Request, res: Response) {
  const parsed = sessionIdSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid session ID" });
  }

  try {
    const data = await cancelSessionService(
      parsed.data.sessionId,
      req.user!.userId
    );

    return res.status(200).json({
      success: true,
      message: "Session cancelled",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function completeSession(req: Request, res: Response) {
  const parsed = sessionIdSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid session ID" });
  }

  try {
    const data = await completeSessionService(
      parsed.data.sessionId,
      req.user!.userId
    );

    return res.status(200).json({
      success: true,
      message: "Session completed",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function markAttendance(req: Request, res: Response) {
  const params = sessionParticipantParamsSchema.safeParse(req.params);
  const body = attendanceSchema.safeParse(req.body);

  if (!params.success || !body.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid attendance request",
    });
  }

  try {
    const data = await markAttendanceService(
      params.data.sessionId,
      req.user!.userId,
      params.data.userId,
      body.data.status
    );

    return res.status(200).json({
      success: true,
      message: "Attendance updated",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}
