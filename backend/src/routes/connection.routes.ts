import { Router } from "express";

import {
  sendConnectionRequest,
  getIncomingRequests,
  getOutgoingRequests,
  acceptConnectionRequest,
rejectConnectionRequest,
getConnectedUsers,
removeConnection,
} from "../controllers/connection.controller";

import { authenticateUser } from "../middleware/auth.middleware";

const router = Router();

router.post("/:receiverId", authenticateUser, sendConnectionRequest);

router.get("/incoming", authenticateUser, getIncomingRequests);

router.get("/outgoing", authenticateUser, getOutgoingRequests);

router.patch(
  "/:connectionId/accept",
  authenticateUser,
  acceptConnectionRequest
);

router.patch(
  "/:connectionId/reject",
  authenticateUser,
  rejectConnectionRequest
);

router.get(
  "/connected",
  authenticateUser,
  getConnectedUsers
);

router.delete(
  "/:connectionId",
  authenticateUser,
  removeConnection
);

export default router;