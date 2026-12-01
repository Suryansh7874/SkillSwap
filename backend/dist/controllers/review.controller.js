"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createReview = createReview;
exports.getUserReviews = getUserReviews;
exports.getSessionReviews = getSessionReviews;
exports.getMyReviews = getMyReviews;
const review_validator_1 = require("../validators/review.validator");
const review_service_1 = require("../services/review.service");
async function createReview(req, res) {
    const parsed = review_validator_1.createReviewSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            errors: parsed.error.flatten(),
        });
    }
    try {
        const data = await (0, review_service_1.createReviewService)(req.user.userId, parsed.data);
        return res.status(201).json({
            success: true,
            message: "Review submitted successfully",
            data,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Internal server error";
        const status = message.includes("already reviewed") ? 409
            : message.includes("not found") ? 404
                : message.includes("Both") || message.includes("Only") ||
                    message.includes("cannot review") ? 400
                    : 500;
        return res.status(status).json({
            success: false,
            message,
        });
    }
}
async function getUserReviews(req, res) {
    const parsed = review_validator_1.reviewUserParamsSchema.safeParse(req.params);
    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid user ID",
        });
    }
    try {
        const data = await (0, review_service_1.getUserReviewsService)(parsed.data.userId);
        return res.status(200).json({
            success: true,
            data,
        });
    }
    catch {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch user reviews",
        });
    }
}
async function getSessionReviews(req, res) {
    const parsed = review_validator_1.reviewSessionParamsSchema.safeParse(req.params);
    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid session ID",
        });
    }
    try {
        const data = await (0, review_service_1.getSessionReviewsService)(parsed.data.sessionId);
        return res.status(200).json({
            success: true,
            count: data.length,
            data,
        });
    }
    catch {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch session reviews",
        });
    }
}
async function getMyReviews(req, res) {
    try {
        const data = await (0, review_service_1.getMyReviewsService)(req.user.userId);
        return res.status(200).json({
            success: true,
            count: data.length,
            data,
        });
    }
    catch {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch your reviews",
        });
    }
}
