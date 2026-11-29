import { Request, Response } from "express";
import { connectionParamsSchema } from "../validators/connection.validator";
import { sendConnectionRequestService } from "../services/connection.service";

export const sendConnectionRequest = async (
  req: Request,
  res: Response
) => {
  try {
    // 1. Validate receiver ID
    const validation = connectionParamsSchema.safeParse(req.params);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid receiver ID",
        errors: validation.error.issues,
      });
    }

    // 2. Get logged-in user's ID
    const senderId = req.user?.userId;

    if (!senderId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { receiverId } = validation.data;

    // 3. Call service
    const connection = await sendConnectionRequestService(
      senderId,
      receiverId
    );

    // 4. Send response
    return res.status(201).json({
      success: true,
      message: "Connection request sent successfully",
      data: connection,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const statusCode =
      message === "User not found or inactive" ? 404 :
      message === "You cannot send a request to yourself" ? 400 :
      409;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};