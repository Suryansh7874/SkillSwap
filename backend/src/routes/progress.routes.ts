import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware";

import {
  createProgress,
  getMyProgress,
  getProgressById,
  updateProgress,
  deleteProgress,
  addMilestone,
  updateMilestone,
  getProgressHistory,
} from "../controllers/progress.controller";

const router = Router();

router.use(authenticateUser);

router.post("/", createProgress);
router.get("/my", getMyProgress);
router.get("/:progressId", getProgressById);
router.patch("/:progressId", updateProgress);
router.delete("/:progressId", deleteProgress);

router.post("/:progressId/milestones", addMilestone);
router.patch("/milestones/:milestoneId", updateMilestone);

router.get("/:progressId/history", getProgressHistory);

export default router;