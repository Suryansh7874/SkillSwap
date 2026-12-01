
import { Request, Response } from "express";

import {
  getMyNotificationsService,
  getUnreadCountService,
  markNotificationReadService,
  markAllNotificationsReadService,
  deleteNotificationService,
} from "../services/notification.service";

function getParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

function handleError(error: unknown, res: Response) {
  const message =
    error instanceof Error ? error.message : "Something went wrong";

  if (message === "Notification not found") {
    return res.status(404).json({
      success: false,
      message,
    });
  }

  console.error("Notification controller error:", error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

function parsePositiveInteger(value: unknown): number | null {
  if (value === undefined) return null;

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return -1;
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return -1;
  }

  return parsed;
}

export async function getMyNotifications(
  req: Request,
  res: Response
) {
  try {
    const parsedPage = parsePositiveInteger(req.query.page);
    const parsedLimit = parsePositiveInteger(req.query.limit);

    if (parsedPage === -1 || parsedLimit === -1) {
      return res.status(400).json({
        success: false,
        message: "Page and limit must be positive integers",
      });
    }

    const page = parsedPage ?? 1;
    const limit = Math.min(parsedLimit ?? 20, 100);

    const unreadOnly = req.query.unreadOnly === "true";

    const result = await getMyNotificationsService(
      req.user!.userId,
      page,
      limit,
      unreadOnly
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getUnreadCount(
  req: Request,
  res: Response
) {
  try {
    const count = await getUnreadCountService(req.user!.userId);

    return res.status(200).json({
      success: true,
      unreadCount: count,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function markNotificationRead(
  req: Request,
  res: Response
) {
  try {
    const notification = await markNotificationReadService(
      req.user!.userId,
      getParam(req.params.notificationId)
    );

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function markAllNotificationsRead(
  req: Request,
  res: Response
) {
  try {
    const result = await markAllNotificationsReadService(
      req.user!.userId
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function deleteNotification(
  req: Request,
  res: Response
) {
  try {
    const result = await deleteNotificationService(
      req.user!.userId,
      getParam(req.params.notificationId)
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleError(error, res);
  }
}
