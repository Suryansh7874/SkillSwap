"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProgress = createProgress;
exports.getMyProgress = getMyProgress;
exports.getProgressById = getProgressById;
exports.updateProgress = updateProgress;
exports.deleteProgress = deleteProgress;
exports.addMilestone = addMilestone;
exports.updateMilestone = updateMilestone;
exports.getProgressHistory = getProgressHistory;
const progress_service_1 = require("../services/progress.service");
const progress_validator_1 = require("../validators/progress.validator");
function getParam(value) {
    return Array.isArray(value) ? value[0] : value;
}
function handleError(res, error) {
    const message = error instanceof Error ? error.message : "Something went wrong";
    const notFound = [
        "Progress not found",
        "Milestone not found",
        "Skill not found",
    ].includes(message);
    const conflict = [
        "Progress already exists for this skill",
        "Milestone is already completed",
    ].includes(message);
    return res.status(notFound ? 404 : conflict ? 409 : 400).json({
        success: false,
        message,
    });
}
async function createProgress(req, res) {
    try {
        const data = progress_validator_1.createProgressSchema.parse(req.body);
        const result = await (0, progress_service_1.createProgressService)(req.user.userId, data);
        return res.status(201).json({
            success: true,
            message: "Learning goal created",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getMyProgress(req, res) {
    try {
        const data = await (0, progress_service_1.getMyProgressService)(req.user.userId);
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getProgressById(req, res) {
    try {
        const data = await (0, progress_service_1.getProgressByIdService)(req.user.userId, getParam(req.params.progressId));
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function updateProgress(req, res) {
    try {
        const data = progress_validator_1.updateProgressSchema.parse(req.body);
        const result = await (0, progress_service_1.updateProgressService)(req.user.userId, getParam(req.params.progressId), data);
        return res.json({
            success: true,
            message: "Progress updated",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function deleteProgress(req, res) {
    try {
        const data = await (0, progress_service_1.deleteProgressService)(req.user.userId, getParam(req.params.progressId));
        return res.json({ success: true, ...data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function addMilestone(req, res) {
    try {
        const data = progress_validator_1.createMilestoneSchema.parse(req.body);
        const result = await (0, progress_service_1.addMilestoneService)(req.user.userId, getParam(req.params.progressId), data);
        return res.status(201).json({
            success: true,
            message: "Milestone added",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function updateMilestone(req, res) {
    try {
        const result = await (0, progress_service_1.updateMilestoneService)(req.user.userId, getParam(req.params.milestoneId));
        return res.json({
            success: true,
            message: "Milestone completed",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getProgressHistory(req, res) {
    try {
        const data = await (0, progress_service_1.getProgressHistoryService)(req.user.userId, getParam(req.params.progressId));
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
