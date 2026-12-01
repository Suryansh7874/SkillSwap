
import api from "./api";
import { getConnectedUsers } from "./connectionService";

// Fetch all accepted connections for the chat sidebar
export const getMessageContacts = async () => {
  const response = await getConnectedUsers();
  return response.data || [];
};

// Fetch conversation history
export const getConversation = async (userId) => {
  const response = await api.get(`/api/messages/${userId}`);
  return response.data;
};

// Mark conversation as read
export const markConversationAsRead = async (userId) => {
  const response = await api.patch(`/api/messages/${userId}/read`);
  return response.data;
};

// Fetch unread message counts
export const getUnreadMessageCounts = async () => {
  const response = await api.get("/api/messages/unread");
  return response.data;
};
