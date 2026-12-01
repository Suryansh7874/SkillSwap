import prisma from "../config/database";

export const getConversationService = async (
  currentUserId: string,
  otherUserId: string
) => {
  if (currentUserId === otherUserId) {
    throw new Error("Cannot open a conversation with yourself");
  }

  const connection = await prisma.connection.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { senderId: currentUserId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: currentUserId },
      ],
    },
  });

  if (!connection) {
    throw new Error("You can view messages only with accepted connections");
  }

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

  // Verify that both users are accepted connections
  const connection = await prisma.connection.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { senderId: currentUserId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: currentUserId },
      ],
    },
  });

  if (!connection) {
    throw new Error("You can mark messages read only with accepted connections");
  }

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