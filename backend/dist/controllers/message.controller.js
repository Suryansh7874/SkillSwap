"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUnreadMessageCounts = exports.markConversationAsRead = exports.getConversation = void 0;
const message_validator_1 = require("../validators/message.validator");
const message_service_1 = require("../services/message.service");
const message_service_2 = require("../services/message.service");
const message_service_3 = require("../services/message.service");
const getConversation = async (req, res) => {
    try {
        const parsed = message_validator_1.conversationParamsSchema.safeParse(req.params);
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
        const messages = await (0, message_service_1.getConversationService)(currentUserId, parsed.data.userId);
        return res.status(200).json({
            success: true,
            count: messages.length,
            data: messages,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        const status = message.includes("accepted connections") ? 403 : 400;
        return res.status(status).json({
            success: false,
            message,
        });
    }
};
exports.getConversation = getConversation;
const markConversationAsRead = async (req, res) => {
    try {
        const parsed = message_validator_1.conversationParamsSchema.safeParse(req.params);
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
        const result = await (0, message_service_2.markConversationAsReadService)(currentUserId, parsed.data.userId);
        return res.status(200).json({
            success: true,
            message: "Messages marked as read",
            data: result,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        const status = message.includes("accepted connections") ? 403 : 400;
        return res.status(status).json({
            success: false,
            message,
        });
    }
};
exports.markConversationAsRead = markConversationAsRead;
const getUnreadMessageCounts = async (req, res) => {
    try {
        const currentUserId = req.user?.userId;
        if (!currentUserId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const data = await (0, message_service_3.getUnreadMessageCountsService)(currentUserId);
        return res.status(200).json({
            success: true,
            data,
        });
    }
    catch (error) {
        console.error("Unread count error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch unread message counts",
        });
    }
};
exports.getUnreadMessageCounts = getUnreadMessageCounts;
