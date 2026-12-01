"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSession = createSession;
exports.getMySessions = getMySessions;
exports.getSession = getSession;
exports.acceptInvitation = acceptInvitation;
exports.rejectInvitation = rejectInvitation;
exports.rescheduleSession = rescheduleSession;
exports.cancelSession = cancelSession;
exports.completeSession = completeSession;
exports.markAttendance = markAttendance;
const session_validator_1 = require("../validators/session.validator");
const session_service_1 = require("../services/session.service");
function handleError(res, error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message.includes("not found")
        ? 404
        : message.includes("not authorized") || message.includes("access denied")
            ? 403
            : 400;
    return res.status(status).json({
        success: false,
        message,
    });
}
async function createSession(req, res) {
    const parsed = session_validator_1.createSessionSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            errors: parsed.error.flatten(),
        });
    }
    try {
        const data = await (0, session_service_1.createSessionService)(req.user.userId, parsed.data);
        return res.status(201).json({
            success: true,
            message: "Session invitation created",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getMySessions(req, res) {
    try {
        const data = await (0, session_service_1.getMySessionsService)(req.user.userId);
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
async function getSession(req, res) {
    const parsed = session_validator_1.sessionIdSchema.safeParse(req.params);
    if (!parsed.success) {
        return res.status(400).json({ success: false, message: "Invalid session ID" });
    }
    try {
        const data = await (0, session_service_1.getSessionService)(parsed.data.sessionId, req.user.userId);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function acceptInvitation(req, res) {
    const parsed = session_validator_1.sessionIdSchema.safeParse(req.params);
    if (!parsed.success) {
        return res.status(400).json({ success: false, message: "Invalid session ID" });
    }
    try {
        const data = await (0, session_service_1.respondToInvitationService)(parsed.data.sessionId, req.user.userId, "ACCEPTED");
        return res.status(200).json({
            success: true,
            message: "Invitation accepted",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function rejectInvitation(req, res) {
    const parsed = session_validator_1.sessionIdSchema.safeParse(req.params);
    if (!parsed.success) {
        return res.status(400).json({ success: false, message: "Invalid session ID" });
    }
    try {
        const data = await (0, session_service_1.respondToInvitationService)(parsed.data.sessionId, req.user.userId, "REJECTED");
        return res.status(200).json({
            success: true,
            message: "Invitation rejected",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function rescheduleSession(req, res) {
    const params = session_validator_1.sessionIdSchema.safeParse(req.params);
    const body = session_validator_1.rescheduleSessionSchema.safeParse(req.body);
    if (!params.success || !body.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid session ID or rescheduling data",
        });
    }
    try {
        const data = await (0, session_service_1.rescheduleSessionService)(params.data.sessionId, req.user.userId, body.data.scheduledAt, body.data.durationMinutes);
        return res.status(200).json({
            success: true,
            message: "Session rescheduled",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function cancelSession(req, res) {
    const parsed = session_validator_1.sessionIdSchema.safeParse(req.params);
    if (!parsed.success) {
        return res.status(400).json({ success: false, message: "Invalid session ID" });
    }
    try {
        const data = await (0, session_service_1.cancelSessionService)(parsed.data.sessionId, req.user.userId);
        return res.status(200).json({
            success: true,
            message: "Session cancelled",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function completeSession(req, res) {
    const parsed = session_validator_1.sessionIdSchema.safeParse(req.params);
    if (!parsed.success) {
        return res.status(400).json({ success: false, message: "Invalid session ID" });
    }
    try {
        const data = await (0, session_service_1.completeSessionService)(parsed.data.sessionId, req.user.userId);
        return res.status(200).json({
            success: true,
            message: "Session completed",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function markAttendance(req, res) {
    const params = session_validator_1.sessionParticipantParamsSchema.safeParse(req.params);
    const body = session_validator_1.attendanceSchema.safeParse(req.body);
    if (!params.success || !body.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid attendance request",
        });
    }
    try {
        const data = await (0, session_service_1.markAttendanceService)(params.data.sessionId, req.user.userId, params.data.userId, body.data.status);
        return res.status(200).json({
            success: true,
            message: "Attendance updated",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
