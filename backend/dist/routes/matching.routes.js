"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const matching_controller_1 = require("../controllers/matching.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticateUser);
router.get("/", matching_controller_1.getSkillMatches);
exports.default = router;
