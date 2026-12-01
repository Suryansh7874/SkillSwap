
import { io } from "socket.io-client";

let socket = null;

export const connectSocket = () => {
  const token = sessionStorage.getItem("skillswap-token");

  if (!token) {
    throw new Error("Authentication token not found. Please log in again.");
  }

  if (socket?.connected) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
  }

  socket = io(
    import.meta.env.VITE_API_URL || "http://localhost:5000",
    {
      auth: { token },
      transports: ["websocket"],
    }
  );

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
