"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeConnectionService = exports.getConnectedUsersService = exports.rejectConnectionRequestService = exports.acceptConnectionRequestService = exports.getOutgoingRequestsService = exports.getIncomingRequestsService = exports.sendConnectionRequestService = void 0;
const database_1 = __importDefault(require("../config/database"));
const sendConnectionRequestService = async (senderId, receiverId) => {
    // 1. Prevent sending request to yourself
    if (senderId === receiverId) {
        throw new Error("You cannot send a request to yourself");
    }
    // 2. Check whether receiver exists
    const receiver = await database_1.default.user.findUnique({
        where: { userId: receiverId },
        select: {
            userId: true,
            accountStatus: true,
        },
    });
    if (!receiver || receiver.accountStatus !== "ACTIVE") {
        throw new Error("User not found or inactive");
    }
    // 3. Check existing request in the same direction
    const existingRequest = await database_1.default.connection.findUnique({
        where: {
            senderId_receiverId: {
                senderId,
                receiverId,
            },
        },
    });
    if (existingRequest) {
        if (existingRequest.status === "PENDING") {
            throw new Error("Connection request already pending");
        }
        if (existingRequest.status === "ACCEPTED") {
            throw new Error("You are already connected");
        }
        // Allow resending a previously rejected request
        return await database_1.default.connection.update({
            where: {
                connectionId: existingRequest.connectionId,
            },
            data: {
                status: "PENDING",
            },
        });
    }
    // 4. Check reverse-direction request
    const reverseRequest = await database_1.default.connection.findUnique({
        where: {
            senderId_receiverId: {
                senderId: receiverId,
                receiverId: senderId,
            },
        },
    });
    if (reverseRequest?.status === "ACCEPTED") {
        throw new Error("You are already connected");
    }
    if (reverseRequest?.status === "PENDING") {
        throw new Error("This user has already sent you a request. Accept their request instead.");
    }
    // 5. Create a new request
    return await database_1.default.connection.create({
        data: {
            senderId,
            receiverId,
        },
    });
};
exports.sendConnectionRequestService = sendConnectionRequestService;
// Get requests received by the logged-in user
const getIncomingRequestsService = async (userId) => {
    return await database_1.default.connection.findMany({
        where: {
            receiverId: userId,
            status: "PENDING",
        },
        include: {
            sender: {
                select: {
                    userId: true,
                    name: true,
                    email: true,
                    college: true,
                    department: true,
                    bio: true,
                    profilePicture: true,
                },
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });
};
exports.getIncomingRequestsService = getIncomingRequestsService;
// Get requests sent by the logged-in user
const getOutgoingRequestsService = async (userId) => {
    return await database_1.default.connection.findMany({
        where: {
            senderId: userId,
            status: "PENDING",
        },
        include: {
            receiver: {
                select: {
                    userId: true,
                    name: true,
                    email: true,
                    college: true,
                    department: true,
                    bio: true,
                    profilePicture: true,
                },
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });
};
exports.getOutgoingRequestsService = getOutgoingRequestsService;
// Accept a connection request
const acceptConnectionRequestService = async (userId, connectionId) => {
    const request = await database_1.default.connection.findUnique({
        where: {
            connectionId,
        },
    });
    if (!request) {
        throw new Error("Connection request not found");
    }
    // Only receiver can accept
    if (request.receiverId !== userId) {
        throw new Error("You are not authorized to accept this request");
    }
    if (request.status !== "PENDING") {
        throw new Error("This request has already been processed");
    }
    return await database_1.default.connection.update({
        where: {
            connectionId,
        },
        data: {
            status: "ACCEPTED",
        },
    });
};
exports.acceptConnectionRequestService = acceptConnectionRequestService;
// Reject a connection request
const rejectConnectionRequestService = async (userId, connectionId) => {
    const request = await database_1.default.connection.findUnique({
        where: {
            connectionId,
        },
    });
    if (!request) {
        throw new Error("Connection request not found");
    }
    // Only receiver can reject
    if (request.receiverId !== userId) {
        throw new Error("You are not authorized to reject this request");
    }
    if (request.status !== "PENDING") {
        throw new Error("This request has already been processed");
    }
    return await database_1.default.connection.update({
        where: {
            connectionId,
        },
        data: {
            status: "REJECTED",
        },
    });
};
exports.rejectConnectionRequestService = rejectConnectionRequestService;
const getConnectedUsersService = async (userId) => {
    const connections = await database_1.default.connection.findMany({
        where: {
            status: "ACCEPTED",
            OR: [
                { senderId: userId },
                { receiverId: userId },
            ],
        },
        include: {
            sender: {
                select: {
                    userId: true,
                    name: true,
                    email: true,
                    college: true,
                    department: true,
                    bio: true,
                    profilePicture: true,
                },
            },
            receiver: {
                select: {
                    userId: true,
                    name: true,
                    email: true,
                    college: true,
                    department: true,
                    bio: true,
                    profilePicture: true,
                },
            },
        },
        orderBy: {
            updatedAt: "desc",
        },
    });
    return connections.map((connection) => ({
        connectionId: connection.connectionId,
        connectedAt: connection.updatedAt,
        user: connection.senderId === userId
            ? connection.receiver
            : connection.sender,
    }));
};
exports.getConnectedUsersService = getConnectedUsersService;
const removeConnectionService = async (userId, connectionId) => {
    const connection = await database_1.default.connection.findUnique({
        where: {
            connectionId,
        },
    });
    if (!connection) {
        throw new Error("Connection not found");
    }
    // Only participants can remove the connection
    if (connection.senderId !== userId &&
        connection.receiverId !== userId) {
        throw new Error("You are not authorized to remove this connection");
    }
    if (connection.status !== "ACCEPTED") {
        throw new Error("Only accepted connections can be removed");
    }
    await database_1.default.connection.delete({
        where: {
            connectionId,
        },
    });
    return { connectionId };
};
exports.removeConnectionService = removeConnectionService;
