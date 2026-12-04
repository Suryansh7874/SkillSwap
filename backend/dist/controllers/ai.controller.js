"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAIStatus = getAIStatus;
exports.getSmartMatches = getSmartMatches;
exports.getPersonalizedRecommendations = getPersonalizedRecommendations;
exports.generateRoadmap = generateRoadmap;
exports.saveRoadmap = saveRoadmap;
exports.toggleRoadmapMilestone = toggleRoadmapMilestone;
exports.getSmartSessionRecommendations = getSmartSessionRecommendations;
const zod_1 = require("zod");
const aiProvider_1 = require("../services/ai/aiProvider");
const matching_service_1 = require("../services/matching.service");
const recommendations_service_1 = require("../services/ai/recommendations.service");
const roadmap_service_1 = require("../services/ai/roadmap.service");
const sessionRecommendations_service_1 = require("../services/ai/sessionRecommendations.service");
const ai_validator_1 = require("../validators/ai.validator");
function handleAIError(res, error, context) {
    if (error instanceof zod_1.ZodError) {
        return res.status(400).json({
            success: false,
            message: "Invalid request parameters",
            errors: error.issues,
        });
    }
    const message = error instanceof Error ? error.message : "Something went wrong";
    if (message === "User not found" || message === "Milestone not found") {
        return res.status(404).json({
            success: false,
            message,
        });
    }
    console.error(`${context} error:`, error);
    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
}
async function getAIStatus(_req, res) {
    return res.status(200).json({
        success: true,
        data: (0, aiProvider_1.getAIProviderStatus)(),
    });
}
async function getSmartMatches(req, res) {
    try {
        const query = ai_validator_1.smartMatchesQuerySchema.parse(req.query);
        const data = await (0, matching_service_1.getSmartSkillMatchesService)(req.user.userId, {
            type: query.type,
            limit: query.limit,
            excludeConnected: query.excludeConnected,
        });
        return res.status(200).json({
            success: true,
            count: data.length,
            data,
        });
    }
    catch (error) {
        return handleAIError(res, error, "Smart skill matching");
    }
}
async function getPersonalizedRecommendations(req, res) {
    try {
        const data = await (0, recommendations_service_1.getPersonalizedRecommendationsService)(req.user.userId);
        return res.status(200).json({
            success: true,
            data,
        });
    }
    catch (error) {
        return handleAIError(res, error, "Personalized recommendations");
    }
}
async function generateRoadmap(req, res) {
    try {
        const input = ai_validator_1.generateRoadmapSchema.parse(req.body);
        const data = await (0, roadmap_service_1.generateLearningRoadmapService)(req.user.userId, input);
        return res.status(200).json({
            success: true,
            data,
        });
    }
    catch (error) {
        return handleAIError(res, error, "Roadmap generation");
    }
}
async function saveRoadmap(req, res) {
    try {
        const input = ai_validator_1.saveRoadmapSchema.parse(req.body);
        const data = await (0, roadmap_service_1.saveGeneratedRoadmapService)(req.user.userId, input);
        return res.status(201).json({
            success: true,
            message: "Learning roadmap saved to your tracker",
            data,
        });
    }
    catch (error) {
        return handleAIError(res, error, "Roadmap save");
    }
}
async function toggleRoadmapMilestone(req, res) {
    try {
        const rawId = req.params.milestoneId;
        const milestoneId = Array.isArray(rawId) ? rawId[0] : rawId;
        const data = await (0, roadmap_service_1.toggleRoadmapMilestoneService)(req.user.userId, milestoneId);
        return res.status(200).json({
            success: true,
            message: "Milestone updated",
            data,
        });
    }
    catch (error) {
        return handleAIError(res, error, "Toggle roadmap milestone");
    }
}
async function getSmartSessionRecommendations(req, res) {
    try {
        const data = await (0, sessionRecommendations_service_1.getSmartSessionRecommendationsService)(req.user.userId);
        return res.status(200).json({
            success: true,
            data,
        });
    }
    catch (error) {
        return handleAIError(res, error, "Smart session recommendations");
    }
}
