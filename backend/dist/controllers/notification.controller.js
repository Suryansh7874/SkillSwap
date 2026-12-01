"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMyNotifications = getMyNotifications;
exports.getUnreadCount = getUnreadCount;
exports.markNotificationRead = markNotificationRead;
exports.markAllNotificationsRead = markAllNotificationsRead;
exports.deleteNotification = deleteNotification;
const notification_service_1 = require("../services/notification.service");
function getParam(value) {
    return Array.isArray(value) ? value[0] : value;
}
function handleError(error, res) {
    const message = error instanceof Error ? error.message : "Something went wrong";
    if (message === "Notification not found") {
        return res.status(404).json({
            success: false,
            message,
        });
    }
    console.error("Notification controller error:", error);
    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
}
function parsePositiveInteger(value) {
    if (value === undefined)
        return null;
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
        return -1;
    }
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
        return -1;
    }
    return parsed;
}
async function getMyNotifications(req, res) {
    try {
        const parsedPage = parsePositiveInteger(req.query.page);
        const parsedLimit = parsePositiveInteger(req.query.limit);
        if (parsedPage === -1 || parsedLimit === -1) {
            return res.status(400).json({
                success: false,
                message: "Page and limit must be positive integers",
            });
        }
        const page = parsedPage ?? 1;
        const limit = Math.min(parsedLimit ?? 20, 100);
        const unreadOnly = req.query.unreadOnly === "true";
        const result = await (0, notification_service_1.getMyNotificationsService)(req.user.userId, page, limit, unreadOnly);
        return res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        return handleError(error, res);
    }
}
async function getUnreadCount(req, res) {
    try {
        const count = await (0, notification_service_1.getUnreadCountService)(req.user.userId);
        return res.status(200).json({
            success: true,
            unreadCount: count,
        });
    }
    catch (error) {
        return handleError(error, res);
    }
}
async function markNotificationRead(req, res) {
    try {
        const notification = await (0, notification_service_1.markNotificationReadService)(req.user.userId, getParam(req.params.notificationId));
        return res.status(200).json({
            success: true,
            message: "Notification marked as read",
            notification,
        });
    }
    catch (error) {
        return handleError(error, res);
    }
}
async function markAllNotificationsRead(req, res) {
    try {
        const result = await (0, notification_service_1.markAllNotificationsReadService)(req.user.userId);
        return res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        return handleError(error, res);
    }
}
async function deleteNotification(req, res) {
    try {
        const result = await (0, notification_service_1.deleteNotificationService)(req.user.userId, getParam(req.params.notificationId));
        return res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        return handleError(error, res);
    }
}
