"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createVerification = createVerification;
exports.getMyVerifications = getMyVerifications;
exports.getPendingVerifications = getPendingVerifications;
exports.reviewVerification = reviewVerification;
exports.endorseSkill = endorseSkill;
exports.getSkillEndorsements = getSkillEndorsements;
exports.getVerifiedSkills = getVerifiedSkills;
const verification_validator_1 = require("../validators/verification.validator");
const verification_service_1 = require("../services/verification.service");
function getParam(value) {
    return Array.isArray(value) ? value[0] : value;
}
function handleError(res, error) {
    const message = error instanceof Error ? error.message : "Something went wrong";
    const notFound = [
        "Skill not found",
        "User not found",
        "Verification not found",
    ].includes(message);
    const forbidden = [
        "You cannot verify your own skill",
        "You cannot endorse yourself",
        "You must be connected to endorse this student",
        "Student has not added this skill to their profile",
    ].includes(message);
    const conflict = [
        "A pending or approved verification already exists",
        "Verification is not pending",
    ].includes(message);
    return res.status(notFound ? 404 : forbidden ? 403 : conflict ? 409 : 400).json({ success: false, message });
}
async function createVerification(req, res) {
    try {
        const data = verification_validator_1.createVerificationSchema.parse(req.body);
        const result = await (0, verification_service_1.createVerificationService)(req.user.userId, data);
        return res.status(201).json({
            success: true,
            message: "Verification request submitted",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getMyVerifications(req, res) {
    try {
        const data = await (0, verification_service_1.getMyVerificationsService)(req.user.userId);
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getPendingVerifications(req, res) {
    try {
        const data = await (0, verification_service_1.getPendingVerificationsService)();
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function reviewVerification(req, res) {
    try {
        const data = verification_validator_1.reviewVerificationSchema.parse(req.body);
        const result = await (0, verification_service_1.reviewVerificationService)(req.user.userId, getParam(req.params.verificationId), data);
        return res.json({
            success: true,
            message: "Verification reviewed",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function endorseSkill(req, res) {
    try {
        const data = verification_validator_1.endorseSkillSchema.parse(req.body);
        const result = await (0, verification_service_1.endorseSkillService)(req.user.userId, data);
        return res.status(201).json({
            success: true,
            message: "Skill endorsed",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getSkillEndorsements(req, res) {
    try {
        const data = await (0, verification_service_1.getSkillEndorsementsService)(getParam(req.params.userId), getParam(req.params.skillId));
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getVerifiedSkills(req, res) {
    try {
        const data = await (0, verification_service_1.getVerifiedSkillsService)(getParam(req.params.userId));
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
