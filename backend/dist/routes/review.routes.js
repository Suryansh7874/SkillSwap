"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const review_controller_1 = require("../controllers/review.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticateUser);
router.post("/", review_controller_1.createReview);
// Keep /my before /:userId to avoid route conflicts.
router.get("/my", review_controller_1.getMyReviews);
router.get("/user/:userId", review_controller_1.getUserReviews);
router.get("/session/:sessionId", review_controller_1.getSessionReviews);
exports.default = router;
