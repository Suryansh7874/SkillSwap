import { Router } from "express";
import { sendConnectionRequest } from "../controllers/connection.controller";
import { authenticateUser } from "../middleware/auth.middleware";

const router = Router();

router.post(
  "/:receiverId",
  authenticateUser,
  sendConnectionRequest
);

export default router;