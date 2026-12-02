"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMyAvailabilityService = getMyAvailabilityService;
exports.getUserAvailabilityService = getUserAvailabilityService;
exports.createAvailabilityService = createAvailabilityService;
exports.deleteAvailabilityService = deleteAvailabilityService;
const database_1 = __importDefault(require("../config/database"));
async function getMyAvailabilityService(userId) {
    return database_1.default.availability.findMany({
        where: { userId },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
}
async function getUserAvailabilityService(targetUserId, requesterId) {
    if (targetUserId !== requesterId) {
        const connection = await database_1.default.connection.findFirst({
            where: {
                status: "ACCEPTED",
                OR: [
                    { senderId: requesterId, receiverId: targetUserId },
                    { senderId: targetUserId, receiverId: requesterId },
                ],
            },
        });
        if (!connection) {
            throw new Error("You can only view availability for accepted connections");
        }
    }
    return database_1.default.availability.findMany({
        where: { userId: targetUserId },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
}
async function createAvailabilityService(userId, data) {
    const existingSlots = await database_1.default.availability.findMany({
        where: {
            userId,
            dayOfWeek: data.dayOfWeek,
        },
    });
    const overlaps = existingSlots.some((slot) => slot.startTime < data.endTime && slot.endTime > data.startTime);
    if (overlaps) {
        throw new Error("This time slot overlaps with an existing availability slot");
    }
    return database_1.default.availability.create({
        data: {
            userId,
            dayOfWeek: data.dayOfWeek,
            startTime: data.startTime,
            endTime: data.endTime,
        },
    });
}
async function deleteAvailabilityService(availabilityId, userId) {
    const slot = await database_1.default.availability.findUnique({
        where: { availabilityId },
    });
    if (!slot || slot.userId !== userId) {
        throw new Error("Availability slot not found or not authorized");
    }
    return database_1.default.availability.delete({
        where: { availabilityId },
    });
}
