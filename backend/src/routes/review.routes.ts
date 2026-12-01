
import { Router } from "express";

import { authenticateUser } from "../middleware/auth.middleware";

import {
  createReview,
  getUserReviews,
  getSessionReviews,
  getMyReviews,
} from "../controllers/review.controller";

const router = Router();

router.use(authenticateUser);

router.post("/", createReview);

// Keep /my before /:userId to avoid route conflicts.
router.get("/my", getMyReviews);
router.get("/user/:userId", getUserReviews);
router.get("/session/:sessionId", getSessionReviews);

export default router;
