"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoverUsers = void 0;
const user_service_1 = require("../services/user.service");
const user_validator_1 = require("../validators/user.validator");
const discoverUsers = async (req, res) => {
    try {
        // 1. Validate query parameters
        const validation = user_validator_1.discoverUsersQuerySchema.safeParse(req.query);
        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid search filters",
                errors: validation.error.flatten(),
            });
            return;
        }
        // 2. Get logged-in user's ID
        const currentUserId = req.user.userId;
        // 3. Fetch matching students
        const result = await (0, user_service_1.discoverUsersService)(currentUserId, validation.data);
        // 4. Send response
        res.status(200).json({
            success: true,
            data: result.users,
            pagination: result.pagination,
        });
    }
    catch (error) {
        console.error("Discover users error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.discoverUsers = discoverUsers;
