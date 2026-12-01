import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware";
import { getSkillMatches } from "../controllers/matching.controller";

const router = Router();

router.use(authenticateUser);

router.get("/", getSkillMatches);

export default router;