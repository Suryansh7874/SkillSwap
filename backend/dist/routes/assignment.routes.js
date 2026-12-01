"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const assignment_controller_1 = require("../controllers/assignment.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticateUser);
// Assignment management
router.post("/", assignment_controller_1.createAssignment);
router.get("/my-created", assignment_controller_1.getAssignmentsCreated);
router.get("/my-submissions", assignment_controller_1.getMySubmissions);
router.get("/:assignmentId", assignment_controller_1.getAssignmentById);
router.patch("/:assignmentId/close", assignment_controller_1.closeAssignment);
// Submission management
router.post("/:assignmentId/submit", assignment_controller_1.submitAssignment);
router.get("/:assignmentId/submissions", assignment_controller_1.getAssignmentSubmissions);
router.patch("/submissions/:submissionId/review", assignment_controller_1.reviewSubmission);
exports.default = router;
