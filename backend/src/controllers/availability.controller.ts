import { Request, Response } from "express";
import {
  availabilityIdSchema,
  availabilityUserIdSchema,
  createAvailabilitySchema,
} from "../validators/availability.validator";
import {
  createAvailabilityService,
  deleteAvailabilityService,
  getMyAvailabilityService,
  getUserAvailabilityService,
} from "../services/availability.service";

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Internal server error";

  const status = message.includes("not found")
    ? 404
    : message.includes("not authorized") || message.includes("only view")
    ? 403
    : 400;

  return res.status(status).json({
    success: false,
    message,
  });
}

export async function getMyAvailability(req: Request, res: Response) {
  try {
    const data = await getMyAvailabilityService(req.user!.userId);
    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getUserAvailability(req: Request, res: Response) {
  const parsed = availabilityUserIdSchema.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid user ID",
    });
  }

  try {
    const data = await getUserAvailabilityService(
      parsed.data.userId,
      req.user!.userId
    );
    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function createAvailability(req: Request, res: Response) {
  const parsed = createAvailabilitySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message:
        parsed.error.issues[0]?.message || "Invalid availability slot data",
      errors: parsed.error.flatten(),
    });
  }

  try {
    const data = await createAvailabilityService(req.user!.userId, parsed.data);
    return res.status(201).json({
      success: true,
      message: "Availability slot added",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function deleteAvailability(req: Request, res: Response) {
  const parsed = availabilityIdSchema.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid availability ID",
    });
  }

  try {
    const data = await deleteAvailabilityService(
      parsed.data.availabilityId,
      req.user!.userId
    );
    return res.status(200).json({
      success: true,
      message: "Availability slot removed",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}
