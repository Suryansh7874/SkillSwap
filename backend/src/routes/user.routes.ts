import { Router } from "express";
import { discoverUsers } from "../controllers/user.controller";
import { authenticateUser } from "../middleware/auth.middleware";

const router = Router();

router.get("/", authenticateUser, discoverUsers);

export default router;