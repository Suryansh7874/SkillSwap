"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_validator_1 = require("../validators/auth.validator");
const auth_controller_2 = require("../controllers/auth.controller");
const auth_validator_2 = require("../validators/auth.validator");
const auth_middleware_1 = require("../middleware/auth.middleware");
const auth_controller_3 = require("../controllers/auth.controller");
const auth_controller_4 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
router.post("/register", (req, res, next) => {
    const result = auth_validator_1.registerSchema.safeParse(req.body);
    if (!result.success) {
        res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            })),
        });
        return;
    }
    req.body = result.data;
    next();
}, auth_controller_1.registerUser);
exports.default = router;
router.post("/login", (req, res, next) => {
    const result = auth_validator_2.loginSchema.safeParse(req.body);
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
}, auth_controller_2.loginUser);
router.get("/me", auth_middleware_1.authenticateUser, auth_controller_3.getCurrentUser);
router.post("/logout", auth_middleware_1.authenticateUser, auth_controller_4.logoutUser);
