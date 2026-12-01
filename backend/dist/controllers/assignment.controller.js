"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAssignment = createAssignment;
exports.getAssignmentsCreated = getAssignmentsCreated;
exports.getAssignmentById = getAssignmentById;
exports.closeAssignment = closeAssignment;
exports.submitAssignment = submitAssignment;
exports.getMySubmissions = getMySubmissions;
exports.getAssignmentSubmissions = getAssignmentSubmissions;
exports.reviewSubmission = reviewSubmission;
const assignment_validator_1 = require("../validators/assignment.validator");
const assignment_service_1 = require("../services/assignment.service");
function getParam(value) {
    return Array.isArray(value) ? value[0] : value;
}
function handleError(res, error) {
    const message = error instanceof Error ? error.message : "Something went wrong";
    const notFound = [
        "Skill not found",
        "Assignment not found",
        "Submission not found",
    ].includes(message);
    const forbidden = [
        "Only the creator can close this assignment",
        "Only the creator can view these submissions",
        "Only the assignment creator can review submissions",
    ].includes(message);
    const conflict = [
        "You cannot submit your own assignment",
        "This assignment is closed",
        "Submission deadline has passed",
        "You have already submitted this assignment and cannot resubmit",
        "This submission has already been reviewed",
    ].includes(message);
    return res.status(notFound ? 404 : forbidden ? 403 : conflict ? 409 : 400).json({
        success: false,
        message,
    });
}
async function createAssignment(req, res) {
    try {
        const data = assignment_validator_1.createAssignmentSchema.parse(req.body);
        const result = await (0, assignment_service_1.createAssignmentService)(req.user.userId, data);
        return res.status(201).json({
            success: true,
            message: "Assignment created successfully",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getAssignmentsCreated(req, res) {
    try {
        const data = await (0, assignment_service_1.getAssignmentsCreatedService)(req.user.userId);
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getAssignmentById(req, res) {
    try {
        const data = await (0, assignment_service_1.getAssignmentByIdService)(getParam(req.params.assignmentId));
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function closeAssignment(req, res) {
    try {
        const data = await (0, assignment_service_1.closeAssignmentService)(req.user.userId, getParam(req.params.assignmentId));
        return res.json({
            success: true,
            message: "Assignment closed",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function submitAssignment(req, res) {
    try {
        const data = assignment_validator_1.submitAssignmentSchema.parse(req.body);
        const result = await (0, assignment_service_1.submitAssignmentService)(req.user.userId, getParam(req.params.assignmentId), data);
        return res.status(201).json({
            success: true,
            message: "Assignment submitted successfully",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getMySubmissions(req, res) {
    try {
        const data = await (0, assignment_service_1.getMySubmissionsService)(req.user.userId);
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getAssignmentSubmissions(req, res) {
    try {
        const data = await (0, assignment_service_1.getAssignmentSubmissionsService)(req.user.userId, getParam(req.params.assignmentId));
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function reviewSubmission(req, res) {
    try {
        const data = assignment_validator_1.reviewSubmissionSchema.parse(req.body);
        const result = await (0, assignment_service_1.reviewSubmissionService)(req.user.userId, getParam(req.params.submissionId), data);
        return res.json({
            success: true,
            message: "Submission reviewed successfully",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
