import prisma from "../config/database";
import { getIO } from "../socket/io";
import { createNotificationService } from "./notification.service";

const FILE_MARKER_START = "[[FILE:";
const FILE_MARKER_END = "]]";

export interface FileAttachmentMeta {
  id: string;
  name: string;
  size: number;
  mime: string;
}

export const encodeFileMessageContent = (
  meta: FileAttachmentMeta,
  caption?: string
) => {
  const header = `${FILE_MARKER_START}${JSON.stringify(meta)}${FILE_MARKER_END}`;
  const trimmedCaption = caption?.trim();
  return trimmedCaption ? `${header}\n${trimmedCaption}` : header;
};

export const parseFileMetaFromContent = (
  content: string
): FileAttachmentMeta | null => {
  if (!content.startsWith(FILE_MARKER_START)) return null;
  const endIdx = content.indexOf(FILE_MARKER_END);
  if (endIdx === -1) return null;

  try {
    const parsed = JSON.parse(
      content.slice(FILE_MARKER_START.length, endIdx)
    ) as Partial<FileAttachmentMeta>;

    if (
      typeof parsed.id === "string" &&
      typeof parsed.name === "string" &&
      typeof parsed.size === "number" &&
      typeof parsed.mime === "string"
    ) {
      return {
        id: parsed.id,
        name: parsed.name,
        size: parsed.size,
        mime: parsed.mime,
      };
    }
    return null;
  } catch {
    return null;
  }
};

const ensureAcceptedConnection = async (
  userA: string,
  userB: string,
  errorMessage: string
) => {
  const connection = await prisma.connection.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { senderId: userA, receiverId: userB },
        { senderId: userB, receiverId: userA },
      ],
    },
  });

  if (!connection) {
    throw new Error(errorMessage);
  }
};

export const getConversationService = async (
  currentUserId: string,
  otherUserId: string
) => {
  if (currentUserId === otherUserId) {
    throw new Error("Cannot open a conversation with yourself");
  }

  await ensureAcceptedConnection(
    currentUserId,
    otherUserId,
    "You can view messages only with accepted connections"
  );

  return await prisma.message.findMany({
    where: {
      OR: [
        { senderId: currentUserId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: currentUserId },
      ],
    },
    orderBy: {
      createdAt: "asc",
    },
    select: {
      messageId: true,
      senderId: true,
      receiverId: true,
      content: true,
      createdAt: true,
      readAt: true,
    },
  });
};

export const markConversationAsReadService = async (
  currentUserId: string,
  otherUserId: string
) => {
  if (currentUserId === otherUserId) {
    throw new Error("Invalid conversation");
  }

  await ensureAcceptedConnection(
    currentUserId,
    otherUserId,
    "You can mark messages read only with accepted connections"
  );

  // Mark only messages received by the current user as read
  const result = await prisma.message.updateMany({
    where: {
      senderId: otherUserId,
      receiverId: currentUserId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return {
    updatedCount: result.count,
  };
};

export const getUnreadMessageCountsService = async (
  currentUserId: string
) => {
  // Find all accepted connections
  const connections = await prisma.connection.findMany({
    where: {
      status: "ACCEPTED",
      OR: [
        { senderId: currentUserId },
        { receiverId: currentUserId },
      ],
    },
    select: {
      senderId: true,
      receiverId: true,
    },
  });

  // Identify the other user in each connection
  const connectedUserIds = connections.map((connection) =>
    connection.senderId === currentUserId
      ? connection.receiverId
      : connection.senderId
  );

  if (connectedUserIds.length === 0) {
    return [];
  }

  // Group unread messages by sender
  const unreadCounts = await prisma.message.groupBy({
    by: ["senderId"],
    where: {
      receiverId: currentUserId,
      senderId: { in: connectedUserIds },
      readAt: null,
    },
    _count: {
      messageId: true,
    },
  });

  return unreadCounts.map((item) => ({
    userId: item.senderId,
    unreadCount: item._count.messageId,
  }));
};

export const createFileMessageService = async ({
  senderId,
  receiverId,
  fileName,
  originalName,
  mimeType,
  fileSize,
  caption,
}: {
  senderId: string;
  receiverId: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  caption?: string;
}) => {
  if (senderId === receiverId) {
    throw new Error("You cannot message yourself");
  }

  await ensureAcceptedConnection(
    senderId,
    receiverId,
    "You can message only accepted connections"
  );

  const content = encodeFileMessageContent(
    {
      id: fileName,
      name: originalName,
      size: fileSize,
      mime: mimeType,
    },
    caption
  );

  const message = await prisma.message.create({
    data: {
      senderId,
      receiverId,
      content,
    },
    select: {
      messageId: true,
      senderId: true,
      receiverId: true,
      content: true,
      createdAt: true,
      readAt: true,
    },
  });

  const io = getIO();
  if (io) {
    io.to(`user_${senderId}`)
      .to(`user_${receiverId}`)
      .emit("new_message", message);
  }

  try {
    const existingUnreadNotification = await prisma.notification.findFirst({
      where: {
        userId: receiverId,
        actorId: senderId,
        type: "NEW_MESSAGE",
        resourceType: "CONVERSATION",
        resourceId: senderId,
        isRead: false,
      },
    });

    if (!existingUnreadNotification) {
      const notification = await createNotificationService({
        userId: receiverId,
        actorId: senderId,
        type: "NEW_MESSAGE",
        title: "New message",
        message: `Sent a file: ${originalName}`,
        resourceType: "CONVERSATION",
        resourceId: senderId,
      });

      if (notification && io) {
        io.to(`user_${receiverId}`).emit("new_notification", notification);
      }
    }
  } catch (notificationError) {
    console.error("File message notification failed:", notificationError);
  }

  return message;
};

export const verifyFileAccessService = async (
  currentUserId: string,
  fileName: string
): Promise<FileAttachmentMeta> => {
  const message = await prisma.message.findFirst({
    where: {
      OR: [{ senderId: currentUserId }, { receiverId: currentUserId }],
      content: {
        startsWith: FILE_MARKER_START,
        contains: `"id":"${fileName}"`,
      },
    },
    select: {
      content: true,
    },
  });

  if (!message) {
    throw new Error("File not found or access denied");
  }

  const meta = parseFileMetaFromContent(message.content);
  if (!meta || meta.id !== fileName) {
    throw new Error("File not found or access denied");
  }

  return meta;
};
