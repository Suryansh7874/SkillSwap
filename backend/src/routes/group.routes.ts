import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware";

import {
  createGroup,
  discoverGroups,
  getMyGroups,
  requestToJoinGroup,
  reviewMembership,
  getGroupRequests,
  leaveGroup,
  archiveGroup,
} from "../controllers/group.controller";

const router = Router();

router.use(authenticateUser);

router.post("/", createGroup);
router.get("/discover", discoverGroups);
router.get("/my", getMyGroups);

router.post("/:groupId/join", requestToJoinGroup);
router.get("/:groupId/requests", getGroupRequests);
router.patch("/memberships/:membershipId/review", reviewMembership);

router.delete("/:groupId/leave", leaveGroup);
router.patch("/:groupId/archive", archiveGroup);

export default router;