import api from "./api";

export const getMySkills = async () => {
  const response = await api.get("/api/skills/my-skills");
  return response.data.data || [];
};

export const addMySkill = async ({ name, category, skillType, proficiency }) => {
  const payload = {
    name: name.trim(),
    skillType,
    ...(category?.trim() ? { category: category.trim() } : {}),
    ...(proficiency ? { proficiency } : {}),
  };

  const response = await api.post("/api/skills", payload);
  return response.data.data;
};

export const deleteMySkill = async (userSkillId) => {
  const response = await api.delete(`/api/skills/${userSkillId}`);
  return response.data;
};

export const discoverSkills = async (filters = {}) => {
  const params = {};

  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.category?.trim()) params.category = filters.category.trim();
  if (filters.skillType) params.skillType = filters.skillType;
  if (filters.proficiency) params.proficiency = filters.proficiency;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;

  const response = await api.get("/api/skills/discover", { params });
  return response.data;
};
