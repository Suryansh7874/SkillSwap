import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware";
import {
  generateRoadmap,
  getAIStatus,
  getPersonalizedRecommendations,
  getSmartMatches,
  getSmartSessionRecommendations,
  saveRoadmap,
  toggleRoadmapMilestone,
} from "../controllers/ai.controller";

const router = Router();

router.use(authenticateUser);

router.get("/status", getAIStatus);
router.get("/smart-matches", getSmartMatches);
router.get("/recommendations", getPersonalizedRecommendations);
router.post("/roadmap/generate", generateRoadmap);
router.post("/roadmap/save", saveRoadmap);
router.patch("/roadmap/milestones/:milestoneId/toggle", toggleRoadmapMilestone);
router.get("/session-recommendations", getSmartSessionRecommendations);

export default router;
