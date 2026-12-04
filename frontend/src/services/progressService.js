
import api from "./api";

// Get all learning goals of the current user
export const getMyProgress = async () => {
  const response = await api.get("/api/progress/my");
  return response.data.data || [];
};

// Get details of one learning goal
export const getProgressById = async (progressId) => {
  const response = await api.get(`/api/progress/${progressId}`);
  return response.data.data;
};

// Create a new learning goal
export const createProgress = async (progressData) => {
  const response = await api.post("/api/progress", progressData);
  return response.data.data;
};

// Update a learning goal
export const updateProgress = async (progressId, progressData) => {
  const response = await api.patch(
    `/api/progress/${progressId}`,
    progressData
  );
  return response.data.data;
};

// Delete a learning goal
export const deleteProgress = async (progressId) => {
  const response = await api.delete(`/api/progress/${progressId}`);
  return response.data;
};

// Add a milestone to a learning goal
export const addMilestone = async (progressId, milestoneData) => {
  const response = await api.post(
    `/api/progress/${progressId}/milestones`,
    milestoneData
  );
  return response.data.data;
};

// Mark a milestone as completed
export const completeMilestone = async (milestoneId) => {
  const response = await api.patch(
    `/api/progress/milestones/${milestoneId}`
  );
  return response.data.data;
};

// Get progress history
export const getProgressHistory = async (progressId) => {
  const response = await api.get(
    `/api/progress/${progressId}/history`
  );
  return response.data.data || [];
};
