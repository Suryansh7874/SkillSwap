"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSkillMatches = getSkillMatches;
const matching_validator_1 = require("../validators/matching.validator");
const matching_service_1 = require("../services/matching.service");
async function getSkillMatches(req, res) {
    try {
        const query = matching_validator_1.matchingQuerySchema.parse(req.query);
        const data = await (0, matching_service_1.getSkillMatchesService)(req.user.userId, query.type);
        return res.json({
            success: true,
            count: data.length,
            data,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        return res.status(message === "User not found" ? 404 : 400).json({
            success: false,
            message,
        });
    }
}
