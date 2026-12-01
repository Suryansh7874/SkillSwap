
import { Request, Response } from "express";

import {
  createGroupSchema,
  reviewMembershipSchema,
} from "../validators/group.validator";

import {
  createGroupService,
  discoverGroupsService,
  getMyGroupsService,
  requestToJoinGroupService,
  reviewMembershipService,
  getGroupRequestsService,
  leaveGroupService,
  archiveGroupService,
} from "../services/group.service";

function getParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong";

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

  return res.status(
    notFound ? 404 : forbidden ? 403 : conflict ? 409 : 400
  ).json({ success: false, message });
}

export async function createGroup(req: Request, res: Response) {
  try {
    const data = createGroupSchema.parse(req.body);
    const result = await createGroupService(req.user!.userId, data);

    return res.status(201).json({
      success: true,
      message: "Group created",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function discoverGroups(req: Request, res: Response) {
  try {
    const search = typeof req.query.search === "string"
      ? req.query.search
      : undefined;

    const category = typeof req.query.category === "string"
      ? req.query.category
      : undefined;

    const data = await discoverGroupsService(search, category);
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getMyGroups(req: Request, res: Response) {
  try {
    const data = await getMyGroupsService(req.user!.userId);
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function requestToJoinGroup(req: Request, res: Response) {
  try {
    const data = await requestToJoinGroupService(
      req.user!.userId,
      getParam(req.params.groupId)
    );

    return res.status(201).json({
      success: true,
      message: "Join request submitted",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function reviewMembership(req: Request, res: Response) {
  try {
    const data = reviewMembershipSchema.parse(req.body);

    const result = await reviewMembershipService(
      req.user!.userId,
      getParam(req.params.membershipId),
      data.status
    );

    return res.json({
      success: true,
      message: "Membership request reviewed",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getGroupRequests(req: Request, res: Response) {
  try {
    const data = await getGroupRequestsService(
      req.user!.userId,
      getParam(req.params.groupId)
    );

    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function leaveGroup(req: Request, res: Response) {
  try {
    const data = await leaveGroupService(
      req.user!.userId,
      getParam(req.params.groupId)
    );

    return res.json({ success: true, ...data });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function archiveGroup(req: Request, res: Response) {
  try {
    const data = await archiveGroupService(
      req.user!.userId,
      getParam(req.params.groupId)
    );

    return res.json({
      success: true,
      message: "Group archived",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}
