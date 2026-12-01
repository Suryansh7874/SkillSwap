
import prisma from "../config/database";
import { NotificationType, Prisma } from "@prisma/client";

interface CreateNotificationInput {
  userId: string;
  actorId?: string;
  type: NotificationType;
  title: string;
  message: string;
  resourceType?: string;
  resourceId?: string;
}

export async function createNotificationService(
  data: CreateNotificationInput
) {
  if (data.userId === data.actorId) {
    return null;
  }

  return prisma.notification.create({
    data: {
      userId: data.userId,
      actorId: data.actorId,
      type: data.type,
      title: data.title,
      message: data.message,
      resourceType: data.resourceType,
      resourceId: data.resourceId,
    },
  });
}

export async function getMyNotificationsService(
  userId: string,
  page = 1,
  limit = 20,
  unreadOnly = false
) {
  const skip = (page - 1) * limit;

  const where: Prisma.NotificationWhereInput = {
    userId,
    ...(unreadOnly ? { isRead: false } : {}),
  };

  const [notifications, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        actor: {
          select: {
            userId: true,
            name: true,
            profilePicture: true,
          },
        },
      },
    }),
    prisma.notification.count({ where }),
  ]);

  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getUnreadCountService(userId: string) {
  return prisma.notification.count({
    where: {
      userId,
      isRead: false,
    },
  });
}

export async function markNotificationReadService(
  userId: string,
  notificationId: string
) {
  const notification = await prisma.notification.findFirst({
    where: {
      notificationId,
      userId,
    },
  });

  if (!notification) {
    throw new Error("Notification not found");
  }

  return prisma.notification.update({
    where: { notificationId },
    data: { isRead: true },
  });
}

export async function markAllNotificationsReadService(userId: string) {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
    },
  });

  return {
    updatedCount: result.count,
  };
}

export async function deleteNotificationService(
  userId: string,
  notificationId: string
) {
  const result = await prisma.notification.deleteMany({
    where: {
      notificationId,
      userId,
    },
  });

  if (result.count === 0) {
    throw new Error("Notification not found");
  }

  return { message: "Notification deleted successfully" };
}
