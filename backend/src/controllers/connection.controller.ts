import { Request, Response } from "express";
import { connectionParamsSchema } from "../validators/connection.validator";
  import {
  sendConnectionRequestService,
  getIncomingRequestsService,
  getOutgoingRequestsService,
  acceptConnectionRequestService,
  rejectConnectionRequestService,
  getConnectedUsersService,
  removeConnectionService,
  
} from "../services/connection.service";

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
// Get incoming connection requests
export const getIncomingRequests = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const requests = await getIncomingRequestsService(userId);

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    console.error("Incoming requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch incoming requests",
    });
  }
};


// Get outgoing connection requests
export const getOutgoingRequests = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const requests = await getOutgoingRequestsService(userId);

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    console.error("Outgoing requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch outgoing requests",
    });
  }
};

// Accept connection request
export const acceptConnectionRequest = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.userId;
    const connectionId = req.params.connectionId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (typeof connectionId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid connection ID",
      });
    }

    const connection = await acceptConnectionRequestService(
      userId,
      connectionId
    );

    return res.status(200).json({
      success: true,
      message: "Connection request accepted",
      data: connection,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const statusCode =
      message === "Connection request not found" ? 404 :
      message === "You are not authorized to accept this request" ? 403 :
      409;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};


// Reject connection request
export const rejectConnectionRequest = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.userId;
    const connectionId = req.params.connectionId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (typeof connectionId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid connection ID",
      });
    }

    const connection = await rejectConnectionRequestService(
      userId,
      connectionId
    );

    return res.status(200).json({
      success: true,
      message: "Connection request rejected",
      data: connection,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const statusCode =
      message === "Connection request not found" ? 404 :
      message === "You are not authorized to reject this request" ? 403 :
      409;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Get all connected students
export const getConnectedUsers = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const connections = await getConnectedUsersService(userId);

    return res.status(200).json({
      success: true,
      count: connections.length,
      data: connections,
    });
  } catch (error) {
    console.error("Get connected users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch connected users",
    });
  }
};


// Remove a connection
export const removeConnection = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.userId;
    const connectionId = req.params.connectionId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (typeof connectionId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid connection ID",
      });
    }

    const result = await removeConnectionService(userId, connectionId);

    return res.status(200).json({
      success: true,
      message: "Connection removed successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const statusCode =
      message === "Connection not found" ? 404 :
      message === "You are not authorized to remove this connection" ? 403 :
      409;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};