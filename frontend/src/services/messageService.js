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

// Upload and send a file attachment in a conversation
export const uploadMessageFile = async (
  receiverId,
  file,
  caption = "",
  onUploadProgress
) => {
  const response = await api.post(`/api/messages/upload/${receiverId}`, file, {
    headers: {
      "Content-Type": "application/octet-stream",
      "x-file-name": encodeURIComponent(file.name || "attachment"),
      "x-file-type": file.type || "application/octet-stream",
      "x-caption": encodeURIComponent(caption.trim()),
    },
    onUploadProgress,
  });

  return response.data;
};

// Download an authenticated message attachment as a Blob
export const downloadMessageFile = async (fileName) => {
  const response = await api.get(`/api/messages/files/${fileName}`, {
    responseType: "blob",
  });

  return response.data;
};
