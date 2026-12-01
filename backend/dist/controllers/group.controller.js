"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createGroup = createGroup;
exports.discoverGroups = discoverGroups;
exports.getMyGroups = getMyGroups;
exports.requestToJoinGroup = requestToJoinGroup;
exports.reviewMembership = reviewMembership;
exports.getGroupRequests = getGroupRequests;
exports.leaveGroup = leaveGroup;
exports.archiveGroup = archiveGroup;
const group_validator_1 = require("../validators/group.validator");
const group_service_1 = require("../services/group.service");
function getParam(value) {
    return Array.isArray(value) ? value[0] : value;
}
function handleError(res, error) {
    const message = error instanceof Error ? error.message : "Something went wrong";
    const notFound = [
        "Group not found",
        "Membership not found",
    ].includes(message);
    const forbidden = [
        "Only group creator can review requests",
        "Only group creator can view requests",
        "Only group creator can archive it",
    ].includes(message);
    const conflict = [
        "Group is archived",
        "You already own this group",
        "Already a group member",
        "Join request already pending",
        "Request is not pending",
        "You are not a member of this group",
        "Group creator cannot leave their group",
    ].includes(message);
    return res.status(notFound ? 404 : forbidden ? 403 : conflict ? 409 : 400).json({ success: false, message });
}
async function createGroup(req, res) {
    try {
        const data = group_validator_1.createGroupSchema.parse(req.body);
        const result = await (0, group_service_1.createGroupService)(req.user.userId, data);
        return res.status(201).json({
            success: true,
            message: "Group created",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function discoverGroups(req, res) {
    try {
        const search = typeof req.query.search === "string"
            ? req.query.search
            : undefined;
        const category = typeof req.query.category === "string"
            ? req.query.category
            : undefined;
        const data = await (0, group_service_1.discoverGroupsService)(search, category);
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getMyGroups(req, res) {
    try {
        const data = await (0, group_service_1.getMyGroupsService)(req.user.userId);
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function requestToJoinGroup(req, res) {
    try {
        const data = await (0, group_service_1.requestToJoinGroupService)(req.user.userId, getParam(req.params.groupId));
        return res.status(201).json({
            success: true,
            message: "Join request submitted",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function reviewMembership(req, res) {
    try {
        const data = group_validator_1.reviewMembershipSchema.parse(req.body);
        const result = await (0, group_service_1.reviewMembershipService)(req.user.userId, getParam(req.params.membershipId), data.status);
        return res.json({
            success: true,
            message: "Membership request reviewed",
            data: result,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function getGroupRequests(req, res) {
    try {
        const data = await (0, group_service_1.getGroupRequestsService)(req.user.userId, getParam(req.params.groupId));
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function leaveGroup(req, res) {
    try {
        const data = await (0, group_service_1.leaveGroupService)(req.user.userId, getParam(req.params.groupId));
        return res.json({ success: true, ...data });
    }
    catch (error) {
        return handleError(res, error);
    }
}
async function archiveGroup(req, res) {
    try {
        const data = await (0, group_service_1.archiveGroupService)(req.user.userId, getParam(req.params.groupId));
        return res.json({
            success: true,
            message: "Group archived",
            data,
        });
    }
    catch (error) {
        return handleError(res, error);
    }
}
