
import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware";

import {
  createSession,
  getMySessions,
  getSession,
  acceptInvitation,
  rejectInvitation,
  rescheduleSession,
  cancelSession,
  completeSession,
  markAttendance,
} from "../controllers/session.controller";

const router = Router();

router.use(authenticateUser);

router.post("/", createSession);
router.get("/my", getMySessions);
router.get("/:sessionId", getSession);

router.patch("/:sessionId/accept", acceptInvitation);
router.patch("/:sessionId/reject", rejectInvitation);
router.patch("/:sessionId/reschedule", rescheduleSession);
router.patch("/:sessionId/cancel", cancelSession);
router.patch("/:sessionId/complete", completeSession);
router.patch("/:sessionId/attendance/:userId", markAttendance);

export default router;
