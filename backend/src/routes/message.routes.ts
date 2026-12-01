import { Router } from "express";
import { getConversation, markConversationAsRead, getUnreadMessageCounts } from "../controllers/message.controller";
import { authenticateUser } from "../middleware/auth.middleware";

const router = Router();

router.get("/:userId", authenticateUser, getConversation);
router.patch("/:userId/read", authenticateUser, markConversationAsRead);
router.get("/unread", authenticateUser, getUnreadMessageCounts);
export default router;