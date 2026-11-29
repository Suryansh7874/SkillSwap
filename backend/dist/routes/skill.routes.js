"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const skill_validator_1 = require("../validators/skill.validator");
const skill_controller_1 = require("../controllers/skill.controller");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.authenticateUser, (req, res, next) => {
    const result = skill_validator_1.addSkillSchema.safeParse(req.body);
    if (!result.success) {
        res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: result.error.issues,
        });
        return;
    }
    req.body = result.data;
    next();
}, skill_controller_1.addSkill);
router.get("/my-skills", auth_middleware_1.authenticateUser, skill_controller_1.getMySkills);
router.delete("/:userSkillId", auth_middleware_1.authenticateUser, skill_controller_1.deleteMySkill);
router.get("/discover", auth_middleware_1.authenticateUser, skill_controller_1.discoverSkills);
exports.default = router;
