"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUnreadMessageCountsService = exports.markConversationAsReadService = exports.getConversationService = void 0;
const database_1 = __importDefault(require("../config/database"));
const getConversationService = async (currentUserId, otherUserId) => {
    if (currentUserId === otherUserId) {
        throw new Error("Cannot open a conversation with yourself");
    }
    const connection = await database_1.default.connection.findFirst({
        where: {
            status: "ACCEPTED",
            OR: [
                { senderId: currentUserId, receiverId: otherUserId },
                { senderId: otherUserId, receiverId: currentUserId },
            ],
        },
    });
    if (!connection) {
        throw new Error("You can view messages only with accepted connections");
    }
    return await database_1.default.message.findMany({
        where: {
            OR: [
                { senderId: currentUserId, receiverId: otherUserId },
                { senderId: otherUserId, receiverId: currentUserId },
            ],
        },
        orderBy: {
            createdAt: "asc",
        },
        select: {
            messageId: true,
            senderId: true,
            receiverId: true,
            content: true,
            createdAt: true,
            readAt: true,
        },
    });
};
exports.getConversationService = getConversationService;
const markConversationAsReadService = async (currentUserId, otherUserId) => {
    if (currentUserId === otherUserId) {
        throw new Error("Invalid conversation");
    }
    // Verify that both users are accepted connections
    const connection = await database_1.default.connection.findFirst({
        where: {
            status: "ACCEPTED",
            OR: [
                { senderId: currentUserId, receiverId: otherUserId },
                { senderId: otherUserId, receiverId: currentUserId },
            ],
        },
    });
    if (!connection) {
        throw new Error("You can mark messages read only with accepted connections");
    }
    // Mark only messages received by the current user as read
    const result = await database_1.default.message.updateMany({
        where: {
            senderId: otherUserId,
            receiverId: currentUserId,
            readAt: null,
        },
        data: {
            readAt: new Date(),
        },
    });
    return {
        updatedCount: result.count,
    };
};
exports.markConversationAsReadService = markConversationAsReadService;
const getUnreadMessageCountsService = async (currentUserId) => {
    // Find all accepted connections
    const connections = await database_1.default.connection.findMany({
        where: {
            status: "ACCEPTED",
            OR: [
                { senderId: currentUserId },
                { receiverId: currentUserId },
            ],
        },
        select: {
            senderId: true,
            receiverId: true,
        },
    });
    // Identify the other user in each connection
    const connectedUserIds = connections.map((connection) => connection.senderId === currentUserId
        ? connection.receiverId
        : connection.senderId);
    if (connectedUserIds.length === 0) {
        return [];
    }
    // Group unread messages by sender
    const unreadCounts = await database_1.default.message.groupBy({
        by: ["senderId"],
        where: {
            receiverId: currentUserId,
            senderId: { in: connectedUserIds },
            readAt: null,
        },
        _count: {
            messageId: true,
        },
    });
    return unreadCounts.map((item) => ({
        userId: item.senderId,
        unreadCount: item._count.messageId,
    }));
};
exports.getUnreadMessageCountsService = getUnreadMessageCountsService;
