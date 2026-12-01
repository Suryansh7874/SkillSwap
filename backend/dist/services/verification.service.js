"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createVerificationService = createVerificationService;
exports.getMyVerificationsService = getMyVerificationsService;
exports.getPendingVerificationsService = getPendingVerificationsService;
exports.reviewVerificationService = reviewVerificationService;
exports.endorseSkillService = endorseSkillService;
exports.getSkillEndorsementsService = getSkillEndorsementsService;
exports.getVerifiedSkillsService = getVerifiedSkillsService;
const database_1 = __importDefault(require("../config/database"));
const notification_service_1 = require("./notification.service");
// Notification helper
async function notifyVerificationEvent(data) {
    try {
        await (0, notification_service_1.createNotificationService)(data);
    }
    catch (error) {
        console.error("Verification notification failed:", error);
    }
}
// Create verification request
async function createVerificationService(userId, data) {
    const skill = await database_1.default.skill.findUnique({
        where: { skillId: data.skillId },
    });
    if (!skill)
        throw new Error("Skill not found");
    const existing = await database_1.default.skillVerification.findFirst({
        where: {
            userId,
            skillId: data.skillId,
            status: { in: ["PENDING", "APPROVED"] },
        },
    });
    if (existing) {
        throw new Error("A pending or approved verification already exists");
    }
    return database_1.default.skillVerification.create({
        data: {
            userId,
            ...data,
        },
        include: { skill: true },
    });
}
// Get current user's verification requests
async function getMyVerificationsService(userId) {
    return database_1.default.skillVerification.findMany({
        where: { userId },
        include: {
            skill: true,
            reviewer: {
                select: { userId: true, name: true },
            },
        },
        orderBy: { createdAt: "desc" },
    });
}
// Get all pending verification requests
// Route must be protected using requireRole("ADMIN")
async function getPendingVerificationsService() {
    return database_1.default.skillVerification.findMany({
        where: { status: "PENDING" },
        include: {
            skill: true,
            user: {
                select: { userId: true, name: true },
            },
        },
        orderBy: { createdAt: "asc" },
    });
}
// Review verification request
async function reviewVerificationService(reviewerId, verificationId, data) {
    // Step 1: Verify reviewer exists and is an active ADMIN
    const reviewer = await database_1.default.user.findUnique({
        where: { userId: reviewerId },
        select: {
            userId: true,
            role: true,
            accountStatus: true,
        },
    });
    if (!reviewer || reviewer.accountStatus !== "ACTIVE") {
        throw new Error("Unauthorized reviewer");
    }
    if (reviewer.role !== "ADMIN") {
        throw new Error("Only admins can review skill verifications");
    }
    // Step 2: Find verification request
    const verification = await database_1.default.skillVerification.findUnique({
        where: { verificationId },
        include: { skill: true },
    });
    if (!verification) {
        throw new Error("Verification not found");
    }
    // Step 3: Prevent self-review
    if (verification.userId === reviewerId) {
        throw new Error("You cannot verify your own skill");
    }
    // Step 4: Only pending requests can be reviewed
    if (verification.status !== "PENDING") {
        throw new Error("Verification is not pending");
    }
    // Step 5: Update verification
    const reviewedVerification = await database_1.default.skillVerification.update({
        where: { verificationId },
        data: {
            reviewerId,
            status: data.status,
            reviewerNote: data.reviewerNote,
            reviewedAt: new Date(),
        },
        include: { skill: true },
    });
    // Step 6: Prepare notification
    const notificationDetails = {
        APPROVED: {
            title: "Skill verification approved",
            message: `Your ${verification.skill.name} skill has been verified successfully.`,
        },
        REJECTED: {
            title: "Skill verification rejected",
            message: `Your verification request for ${verification.skill.name} was rejected.`,
        },
        REVISION_REQUESTED: {
            title: "Verification revision requested",
            message: `Please improve the evidence for your ${verification.skill.name} skill and submit it again.`,
        },
    }[data.status];
    // Step 7: Notify the student
    await notifyVerificationEvent({
        userId: verification.userId,
        actorId: reviewerId,
        type: "VERIFICATION_REVIEWED",
        title: notificationDetails.title,
        message: notificationDetails.message,
        resourceType: "VERIFICATION",
        resourceId: verificationId,
    });
    return reviewedVerification;
}
// Endorse another student's skill
async function endorseSkillService(giverId, data) {
    if (giverId === data.receiverId) {
        throw new Error("You cannot endorse yourself");
    }
    const [receiver, skill, connection] = await Promise.all([
        database_1.default.user.findUnique({
            where: { userId: data.receiverId },
        }),
        database_1.default.skill.findUnique({
            where: { skillId: data.skillId },
        }),
        database_1.default.connection.findFirst({
            where: {
                status: "ACCEPTED",
                OR: [
                    { senderId: giverId, receiverId: data.receiverId },
                    { senderId: data.receiverId, receiverId: giverId },
                ],
            },
        }),
    ]);
    if (!receiver)
        throw new Error("User not found");
    if (!skill)
        throw new Error("Skill not found");
    if (!connection) {
        throw new Error("You must be connected to endorse this student");
    }
    const receiverHasSkill = await database_1.default.userSkill.findFirst({
        where: {
            userId: data.receiverId,
            skillId: data.skillId,
        },
    });
    if (!receiverHasSkill) {
        throw new Error("Student has not added this skill to their profile");
    }
    return database_1.default.skillEndorsement.create({
        data: {
            giverId,
            ...data,
        },
    });
}
// Get endorsements for a particular user's skill
async function getSkillEndorsementsService(userId, skillId) {
    return database_1.default.skillEndorsement.findMany({
        where: {
            receiverId: userId,
            skillId,
        },
        include: {
            giver: {
                select: { userId: true, name: true },
            },
        },
        orderBy: { createdAt: "desc" },
    });
}
// Get officially verified skills of a user
async function getVerifiedSkillsService(userId) {
    return database_1.default.skillVerification.findMany({
        where: {
            userId,
            status: "APPROVED",
        },
        include: {
            skill: true,
            reviewer: {
                select: { userId: true, name: true },
            },
        },
    });
}
