
import api from "./api";

// Send a connection request
export const sendConnectionRequest = async (receiverId) => {
  const response = await api.post(`/api/connections/${receiverId}`);
  return response.data;
};

// Fetch received requests
export const getIncomingRequests = async () => {
  const response = await api.get("/api/connections/incoming");
  return response.data;
};

// Fetch sent requests
export const getOutgoingRequests = async () => {
  const response = await api.get("/api/connections/outgoing");
  return response.data;
};

// Fetch accepted connections
export const getConnectedUsers = async () => {
  const response = await api.get("/api/connections/connected");
  return response.data;
};

// Accept a connection request
export const acceptConnectionRequest = async (connectionId) => {
  const response = await api.patch(
    `/api/connections/${connectionId}/accept`
  );
  return response.data;
};

// Reject a connection request
export const rejectConnectionRequest = async (connectionId) => {
  const response = await api.patch(
    `/api/connections/${connectionId}/reject`
  );
  return response.data;
};

// Remove an accepted connection
export const removeConnection = async (connectionId) => {
  const response = await api.delete(
    `/api/connections/${connectionId}`
  );
  return response.data;
};
