
import prisma from "../config/database";
import { createNotificationService } from "./notification.service";

// Notification helper
async function notifyGroupEvent(
  data: Parameters<typeof createNotificationService>[0]
) {
  try {
    await createNotificationService(data);
  } catch (error) {
    console.error("Group notification failed:", error);
  }
}

export async function createGroupService(
  userId: string,
  data: {
    name: string;
    description: string;
    category?: string;
  }
) {
  return prisma.learningGroup.create({
    data: {
      ...data,
      creatorId: userId,
      members: {
        create: {
          userId,
          role: "ADMIN",
          status: "ACCEPTED",
          joinedAt: new Date(),
        },
      },
    },
    include: {
      members: true,
    },
  });
}

export async function discoverGroupsService(
  search?: string,
  category?: string
) {
  return prisma.learningGroup.findMany({
    where: {
      status: "ACTIVE",
      ...(category ? { category } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      creator: {
        select: { userId: true, name: true },
      },
      _count: {
        select: {
          members: {
            where: { status: "ACCEPTED" },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getMyGroupsService(userId: string) {
  return prisma.groupMember.findMany({
    where: {
      userId,
      status: "ACCEPTED",
    },
    include: {
      group: {
        include: {
          _count: {
            select: {
              members: { where: { status: "ACCEPTED" } },
            },
          },
        },
      },
    },
  });
}

export async function requestToJoinGroupService(
  userId: string,
  groupId: string
) {
  const group = await prisma.learningGroup.findUnique({
    where: { groupId },
  });

  if (!group) throw new Error("Group not found");
  if (group.status !== "ACTIVE") throw new Error("Group is archived");

  if (group.creatorId === userId) {
    throw new Error("You already own this group");
  }

  const existing = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId, userId },
    },
  });

  if (existing?.status === "ACCEPTED") {
    throw new Error("Already a group member");
  }

  if (existing?.status === "PENDING") {
    throw new Error("Join request already pending");
  }

  let membership;

  if (existing) {
    membership = await prisma.groupMember.update({
      where: { membershipId: existing.membershipId },
      data: {
        status: "PENDING",
        joinedAt: null,
      },
    });
  } else {
    membership = await prisma.groupMember.create({
      data: { groupId, userId },
    });
  }

  await notifyGroupEvent({
    userId: group.creatorId,
    actorId: userId,
    type: "GROUP_JOIN_REQUEST",
    title: "New group join request",
    message: `Someone has requested to join your group "${group.name}".`,
    resourceType: "GROUP",
    resourceId: groupId,
  });

  return membership;
}

export async function reviewMembershipService(
  adminId: string,
  membershipId: string,
  status: "ACCEPTED" | "REJECTED"
) {
  const membership = await prisma.groupMember.findUnique({
    where: { membershipId },
    include: { group: true },
  });

  if (!membership) throw new Error("Membership not found");

  if (membership.group.creatorId !== adminId) {
    throw new Error("Only group creator can review requests");
  }

  if (membership.status !== "PENDING") {
    throw new Error("Request is not pending");
  }

  const updatedMembership = await prisma.groupMember.update({
    where: { membershipId },
    data: {
      status,
      joinedAt: status === "ACCEPTED" ? new Date() : null,
    },
  });

  if (status === "ACCEPTED") {
    await notifyGroupEvent({
      userId: membership.userId,
      actorId: adminId,
      type: "GROUP_JOIN_APPROVED",
      title: "Group join request approved",
      message: `Your request to join "${membership.group.name}" has been approved.`,
      resourceType: "GROUP",
      resourceId: membership.groupId,
    });
  }

  return updatedMembership;
}

export async function getGroupRequestsService(
  adminId: string,
  groupId: string
) {
  const group = await prisma.learningGroup.findUnique({
    where: { groupId },
  });

  if (!group) throw new Error("Group not found");

  if (group.creatorId !== adminId) {
    throw new Error("Only group creator can view requests");
  }

  return prisma.groupMember.findMany({
    where: { groupId, status: "PENDING" },
    include: {
      user: {
        select: {
          userId: true,
          name: true,
          bio: true,
        },
      },
    },
  });
}

export async function leaveGroupService(
  userId: string,
  groupId: string
) {
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId, userId },
    },
  });

  if (!membership || membership.status !== "ACCEPTED") {
    throw new Error("You are not a member of this group");
  }

  if (membership.role === "ADMIN") {
    throw new Error("Group creator cannot leave their group");
  }

  await prisma.groupMember.delete({
    where: { membershipId: membership.membershipId },
  });

  return { message: "Left group successfully" };
}

export async function archiveGroupService(
  userId: string,
  groupId: string
) {
  const group = await prisma.learningGroup.findUnique({
    where: { groupId },
  });

  if (!group) throw new Error("Group not found");

  if (group.creatorId !== userId) {
    throw new Error("Only group creator can archive it");
  }

  return prisma.learningGroup.update({
    where: { groupId },
    data: { status: "ARCHIVED" },
  });
}
