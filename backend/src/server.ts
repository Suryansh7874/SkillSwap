
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import prisma from "./config/database";
import authRoutes from "./routes/auth.routes";
import skillRoutes from "./routes/skill.routes";
import profileRoutes from "./routes/profile.routes";
import userRoutes from "./routes/user.routes";
import connectionRoutes from "./routes/connection.routes";
import http from "http";
import { Server } from "socket.io";
import { authenticateSocket } from "./socket/socket.middleware";
import { registerMessageHandlers } from "./socket/message.handler";
import { setIO } from "./socket/io";
import messageRoutes from "./routes/message.routes";
import sessionRoutes from "./routes/session.routes";
import availabilityRoutes from "./routes/availability.routes";
import reviewRoutes from "./routes/review.routes";
import progressRoutes from "./routes/progress.routes";
import assignmentRoutes from "./routes/assignment.routes";
import verificationRoutes from "./routes/verification.routes";
import matchingRoutes from "./routes/matching.routes";
import groupRoutes from "./routes/group.routes";
import notificationRoutes from "./routes/notification.routes";
import aiRoutes from "./routes/ai.routes";

dotenv.config();

const app = express();
const httpServer = http.createServer(app);
// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/users/profile", profileRoutes);
app.use("/api/users", userRoutes);
app.use("/api/connections", connectionRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/availability", availabilityRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/assignments", assignmentRoutes);

app.use("/api/matching", matchingRoutes);
app.use("/api/verifications", verificationRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to SkillMesh API",
  });
});

// Server
const PORT = process.env.PORT || 5000;


const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

io.use(authenticateSocket);
setIO(io);


io.on("connection", (socket) => {
  console.log("New socket connected:", socket.id);

  socket.join(`user_${socket.data.userId}`);
  registerMessageHandlers(io, socket);

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);

  });
  
});

httpServer.listen(PORT, () => {
  console.log(`SkillMesh server running on port ${PORT}`);
});

app.get("/api/health/db", async (req, res) => {
  try {
    const userCount = await prisma.user.count();

    res.status(200).json({
      success: true,
      message: "PostgreSQL connected successfully!",
      totalUsers: userCount,
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});
