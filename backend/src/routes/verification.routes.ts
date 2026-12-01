import { Router } from "express";
import { authenticateUser ,requireRole} from "../middleware/auth.middleware";

import {
  createVerification,
  getMyVerifications,
  getPendingVerifications,
  reviewVerification,
  endorseSkill,
  getSkillEndorsements,
  getVerifiedSkills,
} from "../controllers/verification.controller";

const router = Router();

router.use(authenticateUser);

router.post("/", createVerification);
router.get("/my", getMyVerifications);
router.get("/pending", requireRole("ADMIN"), getPendingVerifications);
router.patch("/:verificationId/review", requireRole("ADMIN"), reviewVerification);

router.post("/endorsements", endorseSkill);
router.get("/endorsements/:userId/:skillId", getSkillEndorsements);
router.get("/verified/:userId", getVerifiedSkills);

export default router;