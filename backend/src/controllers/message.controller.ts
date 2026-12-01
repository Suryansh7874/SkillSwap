import { Request, Response } from "express";
import { conversationParamsSchema } from "../validators/message.validator";
import { getConversationService } from "../services/message.service";
import { markConversationAsReadService } from "../services/message.service";
import { getUnreadMessageCountsService } from "../services/message.service";


export const getConversation = async (
  req: Request,
  res: Response
) => {
  try {
    const parsed = conversationParamsSchema.safeParse(req.params);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const currentUserId = req.user?.userId;

    if (!currentUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const messages = await getConversationService(
      currentUserId,
      parsed.data.userId
    );

    return res.status(200).json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const status = message.includes("accepted connections") ? 403 : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

export const markConversationAsRead = async (
  req: Request,
  res: Response
) => {
  try {
    const parsed = conversationParamsSchema.safeParse(req.params);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const currentUserId = req.user?.userId;

    if (!currentUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const result = await markConversationAsReadService(
      currentUserId,
      parsed.data.userId
    );

    return res.status(200).json({
      success: true,
      message: "Messages marked as read",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const status = message.includes("accepted connections") ? 403 : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

export const getUnreadMessageCounts = async (
  req: Request,
  res: Response
) => {
  try {
    const currentUserId = req.user?.userId;

    if (!currentUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const data = await getUnreadMessageCountsService(currentUserId);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Unread count error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch unread message counts",
    });
  }
};