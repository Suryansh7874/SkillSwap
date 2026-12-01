"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAssignmentService = createAssignmentService;
exports.getAssignmentsCreatedService = getAssignmentsCreatedService;
exports.getAssignmentByIdService = getAssignmentByIdService;
exports.closeAssignmentService = closeAssignmentService;
exports.submitAssignmentService = submitAssignmentService;
exports.getMySubmissionsService = getMySubmissionsService;
exports.getAssignmentSubmissionsService = getAssignmentSubmissionsService;
exports.reviewSubmissionService = reviewSubmissionService;
const database_1 = __importDefault(require("../config/database"));
const notification_service_1 = require("./notification.service");
// Notification helper
async function notifyAssignmentEvent(data) {
    try {
        await (0, notification_service_1.createNotificationService)(data);
    }
    catch (error) {
        console.error("Assignment notification failed:", error);
    }
}
// Create assignment
async function createAssignmentService(creatorId, data) {
    const skill = await database_1.default.skill.findUnique({
        where: { skillId: data.skillId },
    });
    if (!skill)
        throw new Error("Skill not found");
    if (data.deadline &&
        new Date(data.deadline).getTime() <= Date.now()) {
        throw new Error("Deadline must be in the future");
    }
    const assignment = await database_1.default.assignment.create({
        data: {
            creatorId,
            skillId: data.skillId,
            title: data.title,
            description: data.description,
            instructions: data.instructions,
            deadline: data.deadline ? new Date(data.deadline) : null,
        },
        include: {
            skill: true,
            creator: {
                select: {
                    userId: true,
                    name: true,
                },
            },
        },
    });
    // Find students who want to learn this skill
    const learners = await database_1.default.userSkill.findMany({
        where: {
            skillId: data.skillId,
            skillType: "LEARN",
            userId: { not: creatorId },
            user: {
                accountStatus: "ACTIVE",
            },
        },
        select: {
            userId: true,
        },
    });
    // Notify relevant learners
    await Promise.all(learners.map((learner) => notifyAssignmentEvent({
        userId: learner.userId,
        actorId: creatorId,
        type: "ASSIGNMENT_CREATED",
        title: "New skill assignment",
        message: `A new assignment "${data.title}" is available for ${skill.name}.`,
        resourceType: "ASSIGNMENT",
        resourceId: assignment.assignmentId,
    })));
    return assignment;
}
// Get assignments created by user
async function getAssignmentsCreatedService(userId) {
    return database_1.default.assignment.findMany({
        where: { creatorId: userId },
        include: {
            skill: true,
            _count: { select: { submissions: true } },
        },
        orderBy: { createdAt: "desc" },
    });
}
// Get assignment by ID
async function getAssignmentByIdService(assignmentId) {
    const assignment = await database_1.default.assignment.findUnique({
        where: { assignmentId },
        include: {
            skill: true,
            creator: {
                select: {
                    userId: true,
                    name: true,
                },
            },
        },
    });
    if (!assignment)
        throw new Error("Assignment not found");
    return assignment;
}
// Close assignment
async function closeAssignmentService(userId, assignmentId) {
    const assignment = await database_1.default.assignment.findUnique({
        where: { assignmentId },
    });
    if (!assignment)
        throw new Error("Assignment not found");
    if (assignment.creatorId !== userId) {
        throw new Error("Only the creator can close this assignment");
    }
    return database_1.default.assignment.update({
        where: { assignmentId },
        data: { status: "CLOSED" },
    });
}
// Submit assignment
async function submitAssignmentService(studentId, assignmentId, data) {
    const assignment = await database_1.default.assignment.findUnique({
        where: { assignmentId },
    });
    if (!assignment)
        throw new Error("Assignment not found");
    if (assignment.creatorId === studentId) {
        throw new Error("You cannot submit your own assignment");
    }
    if (assignment.status !== "ACTIVE") {
        throw new Error("This assignment is closed");
    }
    if (assignment.deadline && assignment.deadline <= new Date()) {
        throw new Error("Submission deadline has passed");
    }
    const existing = await database_1.default.submission.findUnique({
        where: {
            assignmentId_studentId: {
                assignmentId,
                studentId,
            },
        },
    });
    if (existing && existing.status !== "REVISION_REQUESTED") {
        throw new Error("You have already submitted this assignment and cannot resubmit");
    }
    if (existing) {
        return database_1.default.submission.update({
            where: { submissionId: existing.submissionId },
            data: {
                repositoryUrl: data.repositoryUrl,
                projectUrl: data.projectUrl,
                explanation: data.explanation,
                status: "PENDING",
                feedback: null,
                reviewedAt: null,
            },
        });
    }
    return database_1.default.submission.create({
        data: {
            assignmentId,
            studentId,
            repositoryUrl: data.repositoryUrl,
            projectUrl: data.projectUrl,
            explanation: data.explanation,
        },
    });
}
// Get my submissions
async function getMySubmissionsService(studentId) {
    return database_1.default.submission.findMany({
        where: { studentId },
        include: {
            assignment: {
                include: {
                    skill: true,
                    creator: {
                        select: {
                            userId: true,
                            name: true,
                        },
                    },
                },
            },
        },
        orderBy: { createdAt: "desc" },
    });
}
// Get submissions of an assignment
async function getAssignmentSubmissionsService(creatorId, assignmentId) {
    const assignment = await database_1.default.assignment.findUnique({
        where: { assignmentId },
    });
    if (!assignment)
        throw new Error("Assignment not found");
    if (assignment.creatorId !== creatorId) {
        throw new Error("Only the creator can view these submissions");
    }
    return database_1.default.submission.findMany({
        where: { assignmentId },
        include: {
            student: {
                select: {
                    userId: true,
                    name: true,
                    email: true,
                },
            },
        },
        orderBy: { createdAt: "desc" },
    });
}
// Review submission
async function reviewSubmissionService(creatorId, submissionId, data) {
    const submission = await database_1.default.submission.findUnique({
        where: { submissionId },
        include: {
            assignment: true,
        },
    });
    if (!submission)
        throw new Error("Submission not found");
    if (submission.assignment.creatorId !== creatorId) {
        throw new Error("Only the assignment creator can review submissions");
    }
    if (submission.status !== "PENDING") {
        throw new Error("This submission has already been reviewed");
    }
    const reviewedSubmission = await database_1.default.submission.update({
        where: { submissionId },
        data: {
            status: data.status,
            feedback: data.feedback,
            reviewedAt: new Date(),
        },
    });
    const notificationDetails = {
        APPROVED: {
            title: "Assignment approved",
            message: `Your submission for "${submission.assignment.title}" has been approved.`,
        },
        REVISION_REQUESTED: {
            title: "Revision requested",
            message: `A revision has been requested for "${submission.assignment.title}".`,
        },
        REJECTED: {
            title: "Assignment rejected",
            message: `Your submission for "${submission.assignment.title}" has been rejected.`,
        },
    }[data.status];
    await notifyAssignmentEvent({
        userId: submission.studentId,
        actorId: creatorId,
        type: "ASSIGNMENT_REVIEWED",
        title: notificationDetails.title,
        message: notificationDetails.message,
        resourceType: "ASSIGNMENT",
        resourceId: submission.assignmentId,
    });
    return reviewedSubmission;
}
