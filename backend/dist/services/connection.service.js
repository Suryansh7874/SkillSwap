"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendConnectionRequestService = void 0;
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
