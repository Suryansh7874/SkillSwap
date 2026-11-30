
import api from "./api";

// Send a connection request to another student
export const sendConnectionRequest = async (receiverId) => {
  const response = await api.post(`/api/connections/${receiverId}`);
  return response.data;
};
