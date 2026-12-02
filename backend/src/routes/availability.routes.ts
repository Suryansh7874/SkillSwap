import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware";
import {
  createAvailability,
  deleteAvailability,
  getMyAvailability,
  getUserAvailability,
} from "../controllers/availability.controller";

const router = Router();

router.use(authenticateUser);

router.get("/my", getMyAvailability);
router.get("/user/:userId", getUserAvailability);
router.post("/", createAvailability);
router.delete("/:availabilityId", deleteAvailability);

export default router;
