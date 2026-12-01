
import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware";

import {
  createAssignment,
  getAssignmentsCreated,
  getAssignmentById,
  closeAssignment,
  submitAssignment,
  getMySubmissions,
  getAssignmentSubmissions,
  reviewSubmission,
} from "../controllers/assignment.controller";

const router = Router();

router.use(authenticateUser);

// Assignment management
router.post("/", createAssignment);
router.get("/my-created", getAssignmentsCreated);
router.get("/my-submissions", getMySubmissions);
router.get("/:assignmentId", getAssignmentById);
router.patch("/:assignmentId/close", closeAssignment);

// Submission management
router.post("/:assignmentId/submit", submitAssignment);
router.get("/:assignmentId/submissions", getAssignmentSubmissions);
router.patch("/submissions/:submissionId/review", reviewSubmission);

export default router;
