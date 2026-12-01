"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createNotificationService = createNotificationService;
exports.getMyNotificationsService = getMyNotificationsService;
exports.getUnreadCountService = getUnreadCountService;
exports.markNotificationReadService = markNotificationReadService;
exports.markAllNotificationsReadService = markAllNotificationsReadService;
exports.deleteNotificationService = deleteNotificationService;
const database_1 = __importDefault(require("../config/database"));
async function createNotificationService(data) {
    if (data.userId === data.actorId) {
        return null;
    }
    return database_1.default.notification.create({
        data: {
            userId: data.userId,
            actorId: data.actorId,
            type: data.type,
            title: data.title,
            message: data.message,
            resourceType: data.resourceType,
            resourceId: data.resourceId,
        },
    });
}
async function getMyNotificationsService(userId, page = 1, limit = 20, unreadOnly = false) {
    const skip = (page - 1) * limit;
    const where = {
        userId,
        ...(unreadOnly ? { isRead: false } : {}),
    };
    const [notifications, total] = await Promise.all([
        database_1.default.notification.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip,
            take: limit,
            include: {
                actor: {
                    select: {
                        userId: true,
                        name: true,
                        profilePicture: true,
                    },
                },
            },
        }),
        database_1.default.notification.count({ where }),
    ]);
    return {
        notifications,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}
async function getUnreadCountService(userId) {
    return database_1.default.notification.count({
        where: {
            userId,
            isRead: false,
        },
    });
}
async function markNotificationReadService(userId, notificationId) {
    const notification = await database_1.default.notification.findFirst({
        where: {
            notificationId,
            userId,
        },
    });
    if (!notification) {
        throw new Error("Notification not found");
    }
    return database_1.default.notification.update({
        where: { notificationId },
        data: { isRead: true },
    });
}
async function markAllNotificationsReadService(userId) {
    const result = await database_1.default.notification.updateMany({
        where: {
            userId,
            isRead: false,
        },
        data: {
            isRead: true,
        },
    });
    return {
        updatedCount: result.count,
    };
}
async function deleteNotificationService(userId, notificationId) {
    const result = await database_1.default.notification.deleteMany({
        where: {
            notificationId,
            userId,
        },
    });
    if (result.count === 0) {
        throw new Error("Notification not found");
    }
    return { message: "Notification deleted successfully" };
}
