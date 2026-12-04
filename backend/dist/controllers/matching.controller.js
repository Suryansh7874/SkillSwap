"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSkillMatches = getSkillMatches;
const zod_1 = require("zod");
const matching_validator_1 = require("../validators/matching.validator");
const matching_service_1 = require("../services/matching.service");
async function getSkillMatches(req, res) {
    try {
        // Validate query parameters.
        const query = matching_validator_1.matchingQuerySchema.parse(req.query);
        // Get matches for the authenticated user.
        const data = await (0, matching_service_1.getSkillMatchesService)(req.user.userId, query.type);
        return res.status(200).json({
            success: true,
            count: data.length,
            data,
        });
    }
    catch (error) {
        if (error instanceof zod_1.ZodError) {
            return res.status(400).json({
                success: false,
                message: "Invalid query parameters",
                errors: error.issues,
            });
        }
        const message = error instanceof Error ? error.message : "Something went wrong";
        if (message === "User not found") {
            return res.status(404).json({
                success: false,
                message,
            });
        }
        console.error("Skill matching error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}
