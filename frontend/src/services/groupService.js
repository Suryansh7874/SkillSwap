
import api from "./api";

// Discover active learning groups
export const discoverGroups = async (filters = {}) => {
  const response = await api.get("/api/groups/discover", {
    params: filters,
  });
  return response.data.data || [];
};

// Get groups the current user has joined
export const getMyGroups = async () => {
  const response = await api.get("/api/groups/my");
  return response.data.data || [];
};

// Create a new learning group
export const createGroup = async (groupData) => {
  const response = await api.post("/api/groups", groupData);
  return response.data.data;
};

// Request to join a group
export const requestToJoinGroup = async (groupId) => {
  const response = await api.post(`/api/groups/${groupId}/join`);
  return response.data.data;
};

// Get pending membership requests (group creator only)
export const getGroupRequests = async (groupId) => {
  const response = await api.get(`/api/groups/${groupId}/requests`);
  return response.data.data || [];
};

// Approve or reject a membership request
export const reviewMembership = async (membershipId, status) => {
  const response = await api.patch(
    `/api/groups/memberships/${membershipId}/review`,
    { status }
  );
  return response.data.data;
};

// Leave a learning group
export const leaveGroup = async (groupId) => {
  const response = await api.delete(`/api/groups/${groupId}/leave`);
  return response.data;
};

// Archive a group (creator only)
export const archiveGroup = async (groupId) => {
  const response = await api.patch(`/api/groups/${groupId}/archive`);
  return response.data.data;
};
