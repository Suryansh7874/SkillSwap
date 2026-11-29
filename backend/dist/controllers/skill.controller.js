"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoverSkills = exports.deleteMySkill = exports.getMySkills = exports.addSkill = void 0;
const skill_service_1 = require("../services/skill.service");
const skill_service_2 = require("../services/skill.service");
const skill_validator_1 = require("../validators/skill.validator");
const addSkill = async (req, res) => {
    try {
        const userId = req.user.userId;
        const newUserSkill = await (0, skill_service_1.addSkillService)(userId, req.body);
        res.status(201).json({
            success: true,
            message: "Skill added successfully",
            data: newUserSkill,
        });
    }
    catch (error) {
        if (error instanceof Error &&
            error.message === "You have already added this skill") {
            res.status(409).json({
                success: false,
                message: error.message,
            });
            return;
        }
        console.error("Add skill error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.addSkill = addSkill;
const getMySkills = async (req, res) => {
    try {
        const skills = await (0, skill_service_1.getMySkillsService)(req.user.userId);
        res.status(200).json({
            success: true,
            total: skills.length,
            data: skills,
        });
    }
    catch (error) {
        console.error("Get skills error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getMySkills = getMySkills;
const deleteMySkill = async (req, res) => {
    try {
        const userSkillId = req.params.userSkillId;
        if (typeof userSkillId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid user skill ID",
            });
        }
        await (0, skill_service_1.deleteMySkillService)(req.user.userId, userSkillId);
        res.status(200).json({
            success: true,
            message: "Skill removed successfully",
        });
    }
    catch (error) {
        if (error instanceof Error &&
            error.message === "Skill not found in your profile") {
            res.status(404).json({
                success: false,
                message: error.message,
            });
            return;
        }
        console.error("Delete skill error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.deleteMySkill = deleteMySkill;
const discoverSkills = async (req, res) => {
    try {
        const validation = skill_validator_1.discoverSkillsQuerySchema.safeParse(req.query);
        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid filters",
                errors: validation.error.flatten(),
            });
            return;
        }
        const result = await (0, skill_service_2.discoverSkillsService)(req.user.userId, validation.data);
        res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error("Discover skills error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.discoverSkills = discoverSkills;
