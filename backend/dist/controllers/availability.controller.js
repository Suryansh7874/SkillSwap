"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMyAvailability = getMyAvailability;
exports.getUserAvailability = getUserAvailability;
exports.createAvailability = createAvailability;
exports.deleteAvailability = deleteAvailability;
const availability_validator_1 = require("../validators/availability.validator");
const availability_service_1 = require("../services/availability.service");
function handleError(res, error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message.includes("not found")
        ? 404
        : message.includes("not authorized") || message.includes("only view")
            ? 403
            : 400;
    return res.status(status).json({
        success: false,
        message,
    });
}
async function getMyAvailability(req, res) {
    try {
        const data = await (0, availability_service_1.getMyAvailabilityService)(req.user.userId);
        return res.status(200).json({
            success: true,
            count: data.length,
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getUserAvailability(req, res) {
    const parsed = availability_validator_1.availabilityUserIdSchema.safeParse(req.params);
    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid user ID",
        });
    }
    try {
        const data = await (0, availability_service_1.getUserAvailabilityService)(parsed.data.userId, req.user.userId);
        return res.status(200).json({
            success: true,
            count: data.length,
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function createAvailability(req, res) {
    const parsed = availability_validator_1.createAvailabilitySchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            message: parsed.error.issues[0]?.message || "Invalid availability slot data",
            errors: parsed.error.flatten(),
        });
    }
    try {
        const data = await (0, availability_service_1.createAvailabilityService)(req.user.userId, parsed.data);
        return res.status(201).json({
            success: true,
            message: "Availability slot added",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function deleteAvailability(req, res) {
    const parsed = availability_validator_1.availabilityIdSchema.safeParse(req.params);
    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid availability ID",
        });
    }
    try {
        const data = await (0, availability_service_1.deleteAvailabilityService)(parsed.data.availabilityId, req.user.userId);
        return res.status(200).json({
            success: true,
            message: "Availability slot removed",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
