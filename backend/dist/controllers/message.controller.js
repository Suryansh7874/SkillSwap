"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.downloadMessageFile = exports.uploadMessageFile = exports.getUnreadMessageCounts = exports.markConversationAsRead = exports.getConversation = void 0;
const crypto_1 = __importDefault(require("crypto"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const message_validator_1 = require("../validators/message.validator");
const message_service_1 = require("../services/message.service");
const UPLOAD_DIR = path_1.default.resolve(process.cwd(), "uploads", "messages");
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const BLOCKED_EXTENSIONS = new Set([
    ".exe",
    ".bat",
    ".cmd",
    ".com",
    ".msi",
    ".ps1",
    ".vbs",
    ".scr",
    ".dll",
    ".pif",
    ".hta",
]);
function sanitizeOriginalFileName(rawName) {
    let decoded = rawName;
    try {
        decoded = decodeURIComponent(rawName);
    }
    catch {
        decoded = rawName;
    }
    const base = path_1.default.basename(decoded).replace(/[\r\n\0"]/g, "").trim();
    if (!base)
        return "attachment";
    return base.slice(0, 180);
}
function getSafeExtension(fileName) {
    const ext = path_1.default.extname(fileName).toLowerCase();
    if (!ext || !/^\.[a-z0-9]{1,10}$/.test(ext)) {
        return "";
    }
    return ext;
}
const getConversation = async (req, res) => {
    try {
        const parsed = message_validator_1.conversationParamsSchema.safeParse(req.params);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const currentUserId = req.user?.userId;
        if (!currentUserId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const messages = await (0, message_service_1.getConversationService)(currentUserId, parsed.data.userId);
        return res.status(200).json({
            success: true,
            count: messages.length,
            data: messages,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        const status = message.includes("accepted connections") ? 403 : 400;
        return res.status(status).json({
            success: false,
            message,
        });
    }
};
exports.getConversation = getConversation;
const markConversationAsRead = async (req, res) => {
    try {
        const parsed = message_validator_1.conversationParamsSchema.safeParse(req.params);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const currentUserId = req.user?.userId;
        if (!currentUserId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const result = await (0, message_service_1.markConversationAsReadService)(currentUserId, parsed.data.userId);
        return res.status(200).json({
            success: true,
            message: "Messages marked as read",
            data: result,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        const status = message.includes("accepted connections") ? 403 : 400;
        return res.status(status).json({
            success: false,
            message,
        });
    }
};
exports.markConversationAsRead = markConversationAsRead;
const getUnreadMessageCounts = async (req, res) => {
    try {
        const currentUserId = req.user?.userId;
        if (!currentUserId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const data = await (0, message_service_1.getUnreadMessageCountsService)(currentUserId);
        return res.status(200).json({
            success: true,
            data,
        });
    }
    catch (error) {
        console.error("Unread count error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch unread message counts",
        });
    }
};
exports.getUnreadMessageCounts = getUnreadMessageCounts;
const uploadMessageFile = async (req, res) => {
    let savedFilePath = null;
    try {
        const parsed = message_validator_1.uploadMessageParamsSchema.safeParse(req.params);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid receiver ID",
            });
        }
        const currentUserId = req.user?.userId;
        if (!currentUserId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const fileBuffer = req.body;
        if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please select a non-empty file to upload",
            });
        }
        if (fileBuffer.length > MAX_FILE_SIZE_BYTES) {
            return res.status(413).json({
                success: false,
                message: "File size cannot exceed 10 MB",
            });
        }
        const rawNameHeader = req.headers["x-file-name"];
        const rawName = Array.isArray(rawNameHeader)
            ? rawNameHeader[0]
            : rawNameHeader || "attachment";
        const originalName = sanitizeOriginalFileName(rawName);
        const ext = getSafeExtension(originalName);
        if (ext && BLOCKED_EXTENSIONS.has(ext)) {
            return res.status(400).json({
                success: false,
                message: "Executable file types are not permitted",
            });
        }
        const rawMimeHeader = req.headers["x-file-type"];
        const mimeTypeRaw = Array.isArray(rawMimeHeader)
            ? rawMimeHeader[0]
            : rawMimeHeader || "application/octet-stream";
        const mimeType = typeof mimeTypeRaw === "string" &&
            /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(mimeTypeRaw.trim())
            ? mimeTypeRaw.trim().slice(0, 100)
            : "application/octet-stream";
        const rawCaptionHeader = req.headers["x-caption"];
        const captionHeader = Array.isArray(rawCaptionHeader)
            ? rawCaptionHeader[0]
            : rawCaptionHeader;
        let caption = "";
        if (typeof captionHeader === "string" && captionHeader.trim()) {
            try {
                caption = decodeURIComponent(captionHeader).trim();
            }
            catch {
                caption = captionHeader.trim();
            }
        }
        if (caption.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "File caption cannot exceed 1000 characters",
            });
        }
        await fs_1.default.promises.mkdir(UPLOAD_DIR, { recursive: true });
        const storedFileName = `${crypto_1.default.randomUUID()}${ext}`;
        savedFilePath = path_1.default.join(UPLOAD_DIR, storedFileName);
        await fs_1.default.promises.writeFile(savedFilePath, fileBuffer);
        const createdMessage = await (0, message_service_1.createFileMessageService)({
            senderId: currentUserId,
            receiverId: parsed.data.receiverId,
            fileName: storedFileName,
            originalName,
            mimeType,
            fileSize: fileBuffer.length,
            caption,
        });
        return res.status(201).json({
            success: true,
            message: "File shared successfully",
            data: createdMessage,
        });
    }
    catch (error) {
        if (savedFilePath) {
            await fs_1.default.promises.unlink(savedFilePath).catch(() => { });
        }
        const message = error instanceof Error ? error.message : "Unable to upload file";
        const status = message.includes("accepted connections") ? 403 : 400;
        return res.status(status).json({
            success: false,
            message,
        });
    }
};
exports.uploadMessageFile = uploadMessageFile;
const downloadMessageFile = async (req, res) => {
    try {
        const parsed = message_validator_1.fileParamsSchema.safeParse(req.params);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid file identifier",
            });
        }
        const currentUserId = req.user?.userId;
        if (!currentUserId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const meta = await (0, message_service_1.verifyFileAccessService)(currentUserId, parsed.data.fileName);
        const targetPath = path_1.default.resolve(UPLOAD_DIR, parsed.data.fileName);
        if (!targetPath.startsWith(UPLOAD_DIR + path_1.default.sep)) {
            return res.status(400).json({
                success: false,
                message: "Invalid file path",
            });
        }
        if (!fs_1.default.existsSync(targetPath)) {
            return res.status(404).json({
                success: false,
                message: "File not found on server",
            });
        }
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Content-Type", meta.mime || "application/octet-stream");
        res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(meta.name)}`);
        return res.sendFile(targetPath);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Unable to download file";
        const status = message.includes("not found") ? 404 : 400;
        return res.status(status).json({
            success: false,
            message,
        });
    }
};
exports.downloadMessageFile = downloadMessageFile;
