"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createGroupService = createGroupService;
exports.discoverGroupsService = discoverGroupsService;
exports.getMyGroupsService = getMyGroupsService;
exports.requestToJoinGroupService = requestToJoinGroupService;
exports.reviewMembershipService = reviewMembershipService;
exports.getGroupRequestsService = getGroupRequestsService;
exports.leaveGroupService = leaveGroupService;
exports.archiveGroupService = archiveGroupService;
const database_1 = __importDefault(require("../config/database"));
const notification_service_1 = require("./notification.service");
// Notification helper
async function notifyGroupEvent(data) {
    try {
        await (0, notification_service_1.createNotificationService)(data);
    }
    catch (error) {
        console.error("Group notification failed:", error);
    }
}
async function createGroupService(userId, data) {
    return database_1.default.learningGroup.create({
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
async function discoverGroupsService(search, category) {
    return database_1.default.learningGroup.findMany({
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
async function getMyGroupsService(userId) {
    return database_1.default.groupMember.findMany({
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
async function requestToJoinGroupService(userId, groupId) {
    const group = await database_1.default.learningGroup.findUnique({
        where: { groupId },
    });
    if (!group)
        throw new Error("Group not found");
    if (group.status !== "ACTIVE")
        throw new Error("Group is archived");
    if (group.creatorId === userId) {
        throw new Error("You already own this group");
    }
    const existing = await database_1.default.groupMember.findUnique({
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
        membership = await database_1.default.groupMember.update({
            where: { membershipId: existing.membershipId },
            data: {
                status: "PENDING",
                joinedAt: null,
            },
        });
    }
    else {
        membership = await database_1.default.groupMember.create({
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
async function reviewMembershipService(adminId, membershipId, status) {
    const membership = await database_1.default.groupMember.findUnique({
        where: { membershipId },
        include: { group: true },
    });
    if (!membership)
        throw new Error("Membership not found");
    if (membership.group.creatorId !== adminId) {
        throw new Error("Only group creator can review requests");
    }
    if (membership.status !== "PENDING") {
        throw new Error("Request is not pending");
    }
    const updatedMembership = await database_1.default.groupMember.update({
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
async function getGroupRequestsService(adminId, groupId) {
    const group = await database_1.default.learningGroup.findUnique({
        where: { groupId },
    });
    if (!group)
        throw new Error("Group not found");
    if (group.creatorId !== adminId) {
        throw new Error("Only group creator can view requests");
    }
    return database_1.default.groupMember.findMany({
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
async function leaveGroupService(userId, groupId) {
    const membership = await database_1.default.groupMember.findUnique({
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
    await database_1.default.groupMember.delete({
        where: { membershipId: membership.membershipId },
    });
    return { message: "Left group successfully" };
}
async function archiveGroupService(userId, groupId) {
    const group = await database_1.default.learningGroup.findUnique({
        where: { groupId },
    });
    if (!group)
        throw new Error("Group not found");
    if (group.creatorId !== userId) {
        throw new Error("Only group creator can archive it");
    }
    return database_1.default.learningGroup.update({
        where: { groupId },
        data: { status: "ARCHIVED" },
    });
}
