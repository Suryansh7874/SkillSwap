import api from "./api";

export const getAIStatus = async () => {
  const response = await api.get("/api/ai/status");
  return response.data.data;
};

export const getSmartMatches = async (params = {}) => {
  const response = await api.get("/api/ai/smart-matches", { params });
  return response.data;
};

export const getPersonalizedRecommendations = async () => {
  const response = await api.get("/api/ai/recommendations");
  return response.data.data;
};

export const generateLearningRoadmap = async (payload) => {
  const response = await api.post("/api/ai/roadmap/generate", payload);
  return response.data.data;
};

export const saveLearningRoadmap = async (payload) => {
  const response = await api.post("/api/ai/roadmap/save", payload);
  return response.data.data;
};

export const toggleRoadmapMilestone = async (milestoneId) => {
  const response = await api.patch(
    `/api/ai/roadmap/milestones/${milestoneId}/toggle`
  );
  return response.data.data;
};

export const getMyLearningProgress = async () => {
  const response = await api.get("/api/progress/my");
  return response.data.data || [];
};

export const getSmartSessionRecommendations = async () => {
  const response = await api.get("/api/ai/session-recommendations");
  return response.data.data;
};

export const requestJoinGroup = async (groupId) => {
  const response = await api.post(`/api/groups/${groupId}/join`);
  return response.data;
};
