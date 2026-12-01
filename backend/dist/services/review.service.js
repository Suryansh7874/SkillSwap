"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createReviewService = createReviewService;
exports.getUserReviewsService = getUserReviewsService;
exports.getSessionReviewsService = getSessionReviewsService;
exports.getMyReviewsService = getMyReviewsService;
const database_1 = __importDefault(require("../config/database"));
async function createReviewService(reviewerId, data) {
    if (reviewerId === data.revieweeId) {
        throw new Error("You cannot review yourself");
    }
    const session = await database_1.default.learningSession.findUnique({
        where: { sessionId: data.sessionId },
        include: { participants: true },
    });
    if (!session || session.status !== "COMPLETED") {
        throw new Error("Only completed sessions can be reviewed");
    }
    const reviewer = session.participants.find((p) => p.userId === reviewerId);
    const reviewee = session.participants.find((p) => p.userId === data.revieweeId);
    if (!reviewer || !reviewee) {
        throw new Error("Both students must belong to this session");
    }
    if (reviewer.status !== "ACCEPTED" ||
        reviewee.status !== "ACCEPTED") {
        throw new Error("Both students must have accepted the session");
    }
    if (reviewer.attendanceStatus !== "PRESENT" ||
        reviewee.attendanceStatus !== "PRESENT") {
        throw new Error("Both students must have attended the session");
    }
    const existing = await database_1.default.review.findUnique({
        where: {
            sessionId_reviewerId_revieweeId: {
                sessionId: data.sessionId,
                reviewerId,
                revieweeId: data.revieweeId,
            },
        },
    });
    if (existing) {
        throw new Error("You have already reviewed this student for this session");
    }
    return database_1.default.review.create({
        data: {
            sessionId: data.sessionId,
            reviewerId,
            revieweeId: data.revieweeId,
            rating: data.rating,
            feedback: data.feedback,
        },
        include: {
            reviewer: {
                select: { userId: true, name: true },
            },
            reviewee: {
                select: { userId: true, name: true },
            },
        },
    });
}
async function getUserReviewsService(userId) {
    const [reviews, statistics] = await Promise.all([
        database_1.default.review.findMany({
            where: { revieweeId: userId },
            include: {
                reviewer: {
                    select: { userId: true, name: true },
                },
            },
            orderBy: { createdAt: "desc" },
        }),
        database_1.default.review.aggregate({
            where: { revieweeId: userId },
            _avg: { rating: true },
            _count: { rating: true },
        }),
    ]);
    return {
        reviews,
        statistics: {
            averageRating: statistics._avg.rating ?? 0,
            totalReviews: statistics._count.rating,
        },
    };
}
async function getSessionReviewsService(sessionId) {
    return database_1.default.review.findMany({
        where: { sessionId },
        include: {
            reviewer: {
                select: { userId: true, name: true },
            },
            reviewee: {
                select: { userId: true, name: true },
            },
        },
        orderBy: { createdAt: "desc" },
    });
}
async function getMyReviewsService(reviewerId) {
    return database_1.default.review.findMany({
        where: { reviewerId },
        include: {
            reviewee: {
                select: { userId: true, name: true },
            },
            session: {
                select: {
                    sessionId: true,
                    title: true,
                    scheduledAt: true,
                },
            },
        },
        orderBy: { createdAt: "desc" },
    });
}
