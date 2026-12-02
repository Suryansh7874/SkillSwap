import express, { NextFunction, Request, Response, Router } from "express";
import {
  downloadMessageFile,
  getConversation,
  getUnreadMessageCounts,
  markConversationAsRead,
  uploadMessageFile,
} from "../controllers/message.controller";
import { authenticateUser } from "../middleware/auth.middleware";

const router = Router();

const rawUploadParser = (req: Request, res: Response, next: NextFunction) => {
  express.raw({ type: "*/*", limit: "10mb" })(req, res, (err) => {
    if (err) {
      const status =
        typeof err === "object" &&
        err !== null &&
        "status" in err &&
        err.status === 413
          ? 413
          : 400;
      return res.status(status).json({
        success: false,
        message:
          status === 413
            ? "File size cannot exceed 10 MB"
            : "Unable to read uploaded file",
      });
    }
    return next();
  });
};

router.get("/unread", authenticateUser, getUnreadMessageCounts);
router.get("/files/:fileName", authenticateUser, downloadMessageFile);
router.post(
  "/upload/:receiverId",
  authenticateUser,
  rawUploadParser,
  uploadMessageFile
);
router.get("/:userId", authenticateUser, getConversation);
router.patch("/:userId/read", authenticateUser, markConversationAsRead);

export default router;
