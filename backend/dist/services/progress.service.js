"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProgressService = createProgressService;
exports.getMyProgressService = getMyProgressService;
exports.getProgressByIdService = getProgressByIdService;
exports.updateProgressService = updateProgressService;
exports.deleteProgressService = deleteProgressService;
exports.addMilestoneService = addMilestoneService;
exports.updateMilestoneService = updateMilestoneService;
exports.getProgressHistoryService = getProgressHistoryService;
const database_1 = __importDefault(require("../config/database"));
async function createProgressService(userId, data) {
    const skill = await database_1.default.skill.findUnique({
        where: { skillId: data.skillId },
    });
    if (!skill)
        throw new Error("Skill not found");
    const existing = await database_1.default.learningProgress.findUnique({
        where: {
            userId_skillId: {
                userId,
                skillId: data.skillId,
            },
        },
    });
    if (existing) {
        throw new Error("Progress already exists for this skill");
    }
    return database_1.default.learningProgress.create({
        data: {
            userId,
            skillId: data.skillId,
            learningGoal: data.learningGoal,
            currentLevel: data.currentLevel ?? "BEGINNER",
            targetLevel: data.targetLevel ?? "INTERMEDIATE",
            targetDate: data.targetDate ? new Date(data.targetDate) : null,
            history: {
                create: {
                    percentage: 0,
                    note: "Learning goal created",
                },
            },
        },
        include: {
            skill: true,
            milestones: true,
            history: true,
        },
    });
}
async function getMyProgressService(userId) {
    return database_1.default.learningProgress.findMany({
        where: { userId },
        include: {
            skill: true,
            milestones: true,
        },
        orderBy: { updatedAt: "desc" },
    });
}
async function getProgressByIdService(userId, progressId) {
    const progress = await database_1.default.learningProgress.findFirst({
        where: { progressId, userId },
        include: {
            skill: true,
            milestones: true,
            history: {
                orderBy: { createdAt: "desc" },
            },
        },
    });
    if (!progress)
        throw new Error("Progress not found");
    return progress;
}
async function updateProgressService(userId, progressId, data) {
    const existing = await database_1.default.learningProgress.findFirst({
        where: { progressId, userId },
    });
    if (!existing)
        throw new Error("Progress not found");
    const percentageChanged = data.progressPercentage !== undefined &&
        data.progressPercentage !== existing.progressPercentage;
    const newPercentage = data.progressPercentage ?? existing.progressPercentage;
    const newStatus = newPercentage === 100
        ? "COMPLETED"
        : newPercentage > 0
            ? "IN_PROGRESS"
            : "NOT_STARTED";
    return database_1.default.$transaction(async (tx) => {
        const updated = await tx.learningProgress.update({
            where: { progressId },
            data: {
                learningGoal: data.learningGoal,
                currentLevel: data.currentLevel,
                targetLevel: data.targetLevel,
                progressPercentage: data.progressPercentage,
                targetDate: data.targetDate === undefined
                    ? undefined
                    : data.targetDate === null
                        ? null
                        : new Date(data.targetDate),
                status: newStatus,
            },
            include: {
                skill: true,
                milestones: true,
            },
        });
        if (percentageChanged) {
            await tx.progressHistory.create({
                data: {
                    progressId,
                    percentage: newPercentage,
                    note: data.note ?? "Progress updated",
                },
            });
        }
        return updated;
    });
}
async function deleteProgressService(userId, progressId) {
    const existing = await database_1.default.learningProgress.findFirst({
        where: { progressId, userId },
    });
    if (!existing)
        throw new Error("Progress not found");
    await database_1.default.learningProgress.delete({
        where: { progressId },
    });
    return { message: "Learning progress deleted successfully" };
}
async function addMilestoneService(userId, progressId, data) {
    const progress = await database_1.default.learningProgress.findFirst({
        where: { progressId, userId },
    });
    if (!progress)
        throw new Error("Progress not found");
    return database_1.default.progressMilestone.create({
        data: {
            progressId,
            title: data.title,
            description: data.description,
        },
    });
}
async function updateMilestoneService(userId, milestoneId) {
    const milestone = await database_1.default.progressMilestone.findFirst({
        where: {
            milestoneId,
            progress: { userId },
        },
    });
    if (!milestone)
        throw new Error("Milestone not found");
    if (milestone.status === "COMPLETED") {
        throw new Error("Milestone is already completed");
    }
    return database_1.default.progressMilestone.update({
        where: { milestoneId },
        data: {
            status: "COMPLETED",
            completedAt: new Date(),
        },
    });
}
async function getProgressHistoryService(userId, progressId) {
    const progress = await database_1.default.learningProgress.findFirst({
        where: { progressId, userId },
    });
    if (!progress)
        throw new Error("Progress not found");
    return database_1.default.progressHistory.findMany({
        where: { progressId },
        orderBy: { createdAt: "desc" },
    });
}
