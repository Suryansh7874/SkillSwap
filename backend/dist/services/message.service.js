"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyFileAccessService = exports.createFileMessageService = exports.getUnreadMessageCountsService = exports.markConversationAsReadService = exports.getConversationService = exports.parseFileMetaFromContent = exports.encodeFileMessageContent = void 0;
const database_1 = __importDefault(require("../config/database"));
const io_1 = require("../socket/io");
const notification_service_1 = require("./notification.service");
const FILE_MARKER_START = "[[FILE:";
const FILE_MARKER_END = "]]";
const encodeFileMessageContent = (meta, caption) => {
    const header = `${FILE_MARKER_START}${JSON.stringify(meta)}${FILE_MARKER_END}`;
    const trimmedCaption = caption?.trim();
    return trimmedCaption ? `${header}\n${trimmedCaption}` : header;
};
exports.encodeFileMessageContent = encodeFileMessageContent;
const parseFileMetaFromContent = (content) => {
    if (!content.startsWith(FILE_MARKER_START))
        return null;
    const endIdx = content.indexOf(FILE_MARKER_END);
    if (endIdx === -1)
        return null;
    try {
        const parsed = JSON.parse(content.slice(FILE_MARKER_START.length, endIdx));
        if (typeof parsed.id === "string" &&
            typeof parsed.name === "string" &&
            typeof parsed.size === "number" &&
            typeof parsed.mime === "string") {
            return {
                id: parsed.id,
                name: parsed.name,
                size: parsed.size,
                mime: parsed.mime,
            };
        }
        return null;
    }
    catch {
        return null;
    }
};
exports.parseFileMetaFromContent = parseFileMetaFromContent;
const ensureAcceptedConnection = async (userA, userB, errorMessage) => {
    const connection = await database_1.default.connection.findFirst({
        where: {
            status: "ACCEPTED",
            OR: [
                { senderId: userA, receiverId: userB },
                { senderId: userB, receiverId: userA },
            ],
        },
    });
    if (!connection) {
        throw new Error(errorMessage);
    }
};
const getConversationService = async (currentUserId, otherUserId) => {
    if (currentUserId === otherUserId) {
        throw new Error("Cannot open a conversation with yourself");
    }
    await ensureAcceptedConnection(currentUserId, otherUserId, "You can view messages only with accepted connections");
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
    await ensureAcceptedConnection(currentUserId, otherUserId, "You can mark messages read only with accepted connections");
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
const createFileMessageService = async ({ senderId, receiverId, fileName, originalName, mimeType, fileSize, caption, }) => {
    if (senderId === receiverId) {
        throw new Error("You cannot message yourself");
    }
    await ensureAcceptedConnection(senderId, receiverId, "You can message only accepted connections");
    const content = (0, exports.encodeFileMessageContent)({
        id: fileName,
        name: originalName,
        size: fileSize,
        mime: mimeType,
    }, caption);
    const message = await database_1.default.message.create({
        data: {
            senderId,
            receiverId,
            content,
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
    const io = (0, io_1.getIO)();
    if (io) {
        io.to(`user_${senderId}`)
            .to(`user_${receiverId}`)
            .emit("new_message", message);
    }
    try {
        const existingUnreadNotification = await database_1.default.notification.findFirst({
            where: {
                userId: receiverId,
                actorId: senderId,
                type: "NEW_MESSAGE",
                resourceType: "CONVERSATION",
                resourceId: senderId,
                isRead: false,
            },
        });
        if (!existingUnreadNotification) {
            const notification = await (0, notification_service_1.createNotificationService)({
                userId: receiverId,
                actorId: senderId,
                type: "NEW_MESSAGE",
                title: "New message",
                message: `Sent a file: ${originalName}`,
                resourceType: "CONVERSATION",
                resourceId: senderId,
            });
            if (notification && io) {
                io.to(`user_${receiverId}`).emit("new_notification", notification);
            }
        }
    }
    catch (notificationError) {
        console.error("File message notification failed:", notificationError);
    }
    return message;
};
exports.createFileMessageService = createFileMessageService;
const verifyFileAccessService = async (currentUserId, fileName) => {
    const message = await database_1.default.message.findFirst({
        where: {
            OR: [{ senderId: currentUserId }, { receiverId: currentUserId }],
            content: {
                startsWith: FILE_MARKER_START,
                contains: `"id":"${fileName}"`,
            },
        },
        select: {
            content: true,
        },
    });
    if (!message) {
        throw new Error("File not found or access denied");
    }
    const meta = (0, exports.parseFileMetaFromContent)(message.content);
    if (!meta || meta.id !== fileName) {
        throw new Error("File not found or access denied");
    }
    return meta;
};
exports.verifyFileAccessService = verifyFileAccessService;
