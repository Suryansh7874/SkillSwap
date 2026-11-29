"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const connection_controller_1 = require("../controllers/connection.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
router.post("/:receiverId", auth_middleware_1.authenticateUser, connection_controller_1.sendConnectionRequest);
exports.default = router;
