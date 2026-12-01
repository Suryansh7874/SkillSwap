"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const database_1 = __importDefault(require("./config/database"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const skill_routes_1 = __importDefault(require("./routes/skill.routes"));
const profile_routes_1 = __importDefault(require("./routes/profile.routes"));
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const connection_routes_1 = __importDefault(require("./routes/connection.routes"));
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const socket_middleware_1 = require("./socket/socket.middleware");
const message_handler_1 = require("./socket/message.handler");
const message_routes_1 = __importDefault(require("./routes/message.routes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const httpServer = http_1.default.createServer(app);
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use("/api/auth", auth_routes_1.default);
app.use("/api/skills", skill_routes_1.default);
app.use("/api/users/profile", profile_routes_1.default);
app.use("/api/users", user_routes_1.default);
app.use("/api/connections", connection_routes_1.default);
app.use("/api/messages", message_routes_1.default);
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to SkillMesh API",
    });
});
// Server
const PORT = process.env.PORT || 5000;
const io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"],
        credentials: true,
    },
});
io.use(socket_middleware_1.authenticateSocket);
io.on("connection", (socket) => {
    console.log("New socket connected:", socket.id);
    socket.join(`user_${socket.data.userId}`);
    (0, message_handler_1.registerMessageHandlers)(io, socket);
    socket.on("disconnect", () => {
        console.log("Socket disconnected:", socket.id);
    });
});
httpServer.listen(PORT, () => {
    console.log(`SkillMesh server running on port ${PORT}`);
});
app.get("/api/health/db", async (req, res) => {
    try {
        const userCount = await database_1.default.user.count();
        res.status(200).json({
            success: true,
            message: "PostgreSQL connected successfully!",
            totalUsers: userCount,
        });
    }
    catch (error) {
        console.error("Database connection failed:", error);
        res.status(500).json({
            success: false,
            message: "Database connection failed",
        });
    }
});
