"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeConnection = exports.getConnectedUsers = exports.rejectConnectionRequest = exports.acceptConnectionRequest = exports.getOutgoingRequests = exports.getIncomingRequests = exports.sendConnectionRequest = void 0;
const connection_validator_1 = require("../validators/connection.validator");
const connection_service_1 = require("../services/connection.service");
const sendConnectionRequest = async (req, res) => {
    try {
        // 1. Validate receiver ID
        const validation = connection_validator_1.connectionParamsSchema.safeParse(req.params);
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
        const connection = await (0, connection_service_1.sendConnectionRequestService)(senderId, receiverId);
        // 4. Send response
        return res.status(201).json({
            success: true,
            message: "Connection request sent successfully",
            data: connection,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        const statusCode = message === "User not found or inactive" ? 404 :
            message === "You cannot send a request to yourself" ? 400 :
                409;
        return res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
exports.sendConnectionRequest = sendConnectionRequest;
// Get incoming connection requests
const getIncomingRequests = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const requests = await (0, connection_service_1.getIncomingRequestsService)(userId);
        return res.status(200).json({
            success: true,
            count: requests.length,
            data: requests,
        });
    }
    catch (error) {
        console.error("Incoming requests error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch incoming requests",
        });
    }
};
exports.getIncomingRequests = getIncomingRequests;
// Get outgoing connection requests
const getOutgoingRequests = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const requests = await (0, connection_service_1.getOutgoingRequestsService)(userId);
        return res.status(200).json({
            success: true,
            count: requests.length,
            data: requests,
        });
    }
    catch (error) {
        console.error("Outgoing requests error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch outgoing requests",
        });
    }
};
exports.getOutgoingRequests = getOutgoingRequests;
// Accept connection request
const acceptConnectionRequest = async (req, res) => {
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
        const connection = await (0, connection_service_1.acceptConnectionRequestService)(userId, connectionId);
        return res.status(200).json({
            success: true,
            message: "Connection request accepted",
            data: connection,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        const statusCode = message === "Connection request not found" ? 404 :
            message === "You are not authorized to accept this request" ? 403 :
                409;
        return res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
exports.acceptConnectionRequest = acceptConnectionRequest;
// Reject connection request
const rejectConnectionRequest = async (req, res) => {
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
        const connection = await (0, connection_service_1.rejectConnectionRequestService)(userId, connectionId);
        return res.status(200).json({
            success: true,
            message: "Connection request rejected",
            data: connection,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        const statusCode = message === "Connection request not found" ? 404 :
            message === "You are not authorized to reject this request" ? 403 :
                409;
        return res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
exports.rejectConnectionRequest = rejectConnectionRequest;
// Get all connected students
const getConnectedUsers = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const connections = await (0, connection_service_1.getConnectedUsersService)(userId);
        return res.status(200).json({
            success: true,
            count: connections.length,
            data: connections,
        });
    }
    catch (error) {
        console.error("Get connected users error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch connected users",
        });
    }
};
exports.getConnectedUsers = getConnectedUsers;
// Remove a connection
const removeConnection = async (req, res) => {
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
        const result = await (0, connection_service_1.removeConnectionService)(userId, connectionId);
        return res.status(200).json({
            success: true,
            message: "Connection removed successfully",
            data: result,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        const statusCode = message === "Connection not found" ? 404 :
            message === "You are not authorized to remove this connection" ? 403 :
                409;
        return res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
exports.removeConnection = removeConnection;
