"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importStar(require("express"));
const message_controller_1 = require("../controllers/message.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
const rawUploadParser = (req, res, next) => {
    express_1.default.raw({ type: "*/*", limit: "10mb" })(req, res, (err) => {
        if (err) {
            const status = typeof err === "object" &&
                err !== null &&
                "status" in err &&
                err.status === 413
                ? 413
                : 400;
            return res.status(status).json({
                success: false,
                message: status === 413
                    ? "File size cannot exceed 10 MB"
                    : "Unable to read uploaded file",
            });
        }
        return next();
    });
};
router.get("/unread", auth_middleware_1.authenticateUser, message_controller_1.getUnreadMessageCounts);
router.get("/files/:fileName", auth_middleware_1.authenticateUser, message_controller_1.downloadMessageFile);
router.post("/upload/:receiverId", auth_middleware_1.authenticateUser, rawUploadParser, message_controller_1.uploadMessageFile);
router.get("/:userId", auth_middleware_1.authenticateUser, message_controller_1.getConversation);
router.patch("/:userId/read", auth_middleware_1.authenticateUser, message_controller_1.markConversationAsRead);
exports.default = router;
