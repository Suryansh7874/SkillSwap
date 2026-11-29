import api from "./api";

export const updateMyProfile = async (profileData) => {
  const response = await api.patch("/api/users/profile", profileData);
  return response.data.data;
};

export const getPublicProfile = async (userId) => {
  const response = await api.get(`/api/users/profile/${userId}`);
  return response.data.data;
};
