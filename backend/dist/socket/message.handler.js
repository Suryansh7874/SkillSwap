"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerMessageHandlers = void 0;
const database_1 = __importDefault(require("../config/database"));
const message_service_1 = require("../services/message.service");
const registerMessageHandlers = (io, socket) => {
    socket.on("send_message", async (payload, acknowledge) => {
        try {
            const senderId = socket.data.userId;
            // 1. Validate input
            if (!payload ||
                typeof payload.receiverId !== "string" ||
                typeof payload.content !== "string") {
                return acknowledge?.({
                    success: false,
                    message: "Invalid message payload",
                });
            }
            const receiverId = payload.receiverId;
            const content = payload.content.trim();
            if (!content || content.length > 2000) {
                return acknowledge?.({
                    success: false,
                    message: "Message must contain 1-2000 characters",
                });
            }
            // 2. Prevent messaging yourself
            if (senderId === receiverId) {
                return acknowledge?.({
                    success: false,
                    message: "You cannot message yourself",
                });
            }
            // 3. Check accepted connection
            const connection = await database_1.default.connection.findFirst({
                where: {
                    status: "ACCEPTED",
                    OR: [
                        { senderId, receiverId },
                        { senderId: receiverId, receiverId: senderId },
                    ],
                },
            });
            if (!connection) {
                return acknowledge?.({
                    success: false,
                    message: "You can message only accepted connections",
                });
            }
            // 4. Save message in PostgreSQL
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
            // 5. Deliver to both users' rooms
            io.to(`user_${senderId}`)
                .to(`user_${receiverId}`)
                .emit("new_message", message);
            // 6. Acknowledge successful sending
            acknowledge?.({
                success: true,
                data: message,
            });
        }
        catch (error) {
            console.error("Send message error:", error);
            acknowledge?.({
                success: false,
                message: "Unable to send message",
            });
        }
    });
    socket.on("mark_as_read", async (payload, acknowledge) => {
        try {
            const currentUserId = socket.data.userId;
            if (!payload ||
                typeof payload.otherUserId !== "string") {
                return acknowledge?.({
                    success: false,
                    message: "Invalid payload",
                });
            }
            const otherUserId = payload.otherUserId;
            // Mark received messages as read
            const result = await (0, message_service_1.markConversationAsReadService)(currentUserId, otherUserId);
            const readAt = new Date();
            // Notify the sender in real time
            io.to(`user_${otherUserId}`).emit("message_read", {
                readerId: currentUserId,
                readAt,
                updatedCount: result.updatedCount,
            });
            acknowledge?.({
                success: true,
                data: result,
            });
        }
        catch (error) {
            console.error("Mark as read error:", error);
            acknowledge?.({
                success: false,
                message: error instanceof Error
                    ? error.message
                    : "Unable to mark messages as read",
            });
        }
    });
};
exports.registerMessageHandlers = registerMessageHandlers;
