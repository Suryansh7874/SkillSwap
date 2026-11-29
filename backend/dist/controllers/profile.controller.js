"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPublicProfile = exports.updateProfile = void 0;
const profile_service_1 = require("../services/profile.service");
const profile_validator_1 = require("../validators/profile.validator");
const profile_service_2 = require("../services/profile.service");
const updateProfile = async (req, res) => {
    try {
        const validation = profile_validator_1.updateProfileSchema.safeParse(req.body);
        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid profile data",
                errors: validation.error.flatten(),
            });
            return;
        }
        const updatedUser = await (0, profile_service_1.updateProfileService)(req.user.userId, validation.data);
        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: updatedUser,
        });
    }
    catch (error) {
        console.error("Update profile error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.updateProfile = updateProfile;
const getPublicProfile = async (req, res) => {
    try {
        const userId = req.params.userId;
        if (typeof userId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const profile = await (0, profile_service_2.getPublicProfileService)(userId);
        res.status(200).json({
            success: true,
            data: profile,
        });
    }
    catch (error) {
        if (error instanceof Error && error.message === "USER_NOT_FOUND") {
            res.status(404).json({
                success: false,
                message: "Student profile not found",
            });
            return;
        }
        console.error("Get public profile error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getPublicProfile = getPublicProfile;
