"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const profile_controller_1 = require("../controllers/profile.controller");
const router = (0, express_1.Router)();
router.patch("/", auth_middleware_1.authenticateUser, profile_controller_1.updateProfile);
router.get("/:userId", auth_middleware_1.authenticateUser, profile_controller_1.getPublicProfile);
exports.default = router;
