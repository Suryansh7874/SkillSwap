import api from "./api";

export const getMyNotifications = async (params = {}) => {
  const response = await api.get("/api/notifications", { params });
  return response.data;
};

export const getUnreadNotificationCount = async () => {
  const response = await api.get("/api/notifications/unread-count");
  return response.data.unreadCount ?? 0;
};

export const markNotificationAsRead = async (notificationId) => {
  const response = await api.patch(
    `/api/notifications/${notificationId}/read`
  );
  return response.data;
};

export const markAllNotificationsAsRead = async () => {
  const response = await api.patch("/api/notifications/read-all");
  return response.data;
};

export const deleteNotification = async (notificationId) => {
  const response = await api.delete(`/api/notifications/${notificationId}`);
  return response.data;
};
