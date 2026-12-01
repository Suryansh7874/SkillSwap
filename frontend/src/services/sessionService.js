import api from "./api";

// Fetch all learning sessions for the logged-in user
export const getMySessions = async () => {
  const response = await api.get("/api/sessions/my");
  return response.data;
};

// Fetch details for a single learning session
export const getSessionById = async (sessionId) => {
  const response = await api.get(`/api/sessions/${sessionId}`);
  return response.data;
};

// Schedule a new learning session and invite an accepted connection
export const createSession = async (payload) => {
  const response = await api.post("/api/sessions", payload);
  return response.data;
};

// Accept a pending session invitation
export const acceptSessionInvitation = async (sessionId) => {
  const response = await api.patch(`/api/sessions/${sessionId}/accept`);
  return response.data;
};

// Reject a pending session invitation
export const rejectSessionInvitation = async (sessionId) => {
  const response = await api.patch(`/api/sessions/${sessionId}/reject`);
  return response.data;
};

// Reschedule an existing session (organizer only)
export const rescheduleSession = async (sessionId, payload) => {
  const response = await api.patch(
    `/api/sessions/${sessionId}/reschedule`,
    payload
  );
  return response.data;
};

// Cancel a scheduled session (organizer only)
export const cancelSession = async (sessionId) => {
  const response = await api.patch(`/api/sessions/${sessionId}/cancel`);
  return response.data;
};

// Mark a scheduled session as completed after its end time (organizer only)
export const completeSession = async (sessionId) => {
  const response = await api.patch(`/api/sessions/${sessionId}/complete`);
  return response.data;
};

// Mark participant attendance for a completed session (organizer only)
export const markSessionAttendance = async (sessionId, userId, status) => {
  const response = await api.patch(
    `/api/sessions/${sessionId}/attendance/${userId}`,
    { status }
  );
  return response.data;
};

// Fetch logged-in user's weekly availability slots
export const getMyAvailability = async () => {
  const response = await api.get("/api/availability/my");
  return response.data;
};

// Fetch an accepted connection's weekly availability slots
export const getUserAvailability = async (userId) => {
  const response = await api.get(`/api/availability/user/${userId}`);
  return response.data;
};

// Add a weekly availability slot
export const createAvailabilitySlot = async (payload) => {
  const response = await api.post("/api/availability", payload);
  return response.data;
};

// Remove a weekly availability slot
export const deleteAvailabilitySlot = async (availabilityId) => {
  const response = await api.delete(`/api/availability/${availabilityId}`);
  return response.data;
};
