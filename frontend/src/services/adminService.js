import api from "./api";
import { getAIStatus } from "./aiService";
import { discoverSkills } from "./skillService";

export const getDatabaseHealth = async () => {
  const response = await api.get("/api/health/db");
  return response.data;
};

export const getPendingVerifications = async () => {
  const response = await api.get("/api/verifications/pending");
  return response.data.data || [];
};

export const reviewVerification = async (
  verificationId,
  { status, reviewerNote }
) => {
  const response = await api.patch(
    `/api/verifications/${verificationId}/review`,
    {
      status,
      reviewerNote: reviewerNote.trim(),
    }
  );
  return response.data;
};

export const getVerifiedSkillsForUser = async (userId) => {
  const response = await api.get(`/api/verifications/verified/${userId}`);
  return response.data.data || [];
};

export const getAdminUsers = async (filters = {}) => {
  const params = {};

  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.college?.trim()) params.college = filters.college.trim();
  if (filters.department?.trim()) params.department = filters.department.trim();
  if (filters.skill?.trim()) params.skill = filters.skill.trim();
  if (filters.skillType) params.skillType = filters.skillType;
  if (filters.proficiency) params.proficiency = filters.proficiency;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;

  const response = await api.get("/api/users", { params });
  return response.data;
};

export const getUserReviews = async (userId) => {
  const response = await api.get(`/api/reviews/user/${userId}`);
  return response.data.data || {
    reviews: [],
    statistics: { averageRating: 0, totalReviews: 0 },
  };
};

export const discoverStudyGroups = async ({ search = "", category = "" } = {}) => {
  const params = {};
  if (search.trim()) params.search = search.trim();
  if (category.trim()) params.category = category.trim();

  const response = await api.get("/api/groups/discover", { params });
  return response.data.data || [];
};

export const createStudyGroup = async ({ name, description, category }) => {
  const payload = {
    name: name.trim(),
    description: description.trim(),
    ...(category?.trim() ? { category: category.trim() } : {}),
  };

  const response = await api.post("/api/groups", payload);
  return response.data;
};

export const fetchPlatformSnapshot = async () => {
  const [dbRes, usersRes, skillsRes, pendingRes, groupsRes, aiRes] =
    await Promise.allSettled([
      getDatabaseHealth(),
      getAdminUsers({ page: 1, limit: 50 }),
      discoverSkills({ page: 1, limit: 50 }),
      getPendingVerifications(),
      discoverStudyGroups(),
      getAIStatus(),
    ]);

  return {
    dbHealth: dbRes.status === "fulfilled" ? dbRes.value : null,
    usersData: usersRes.status === "fulfilled" ? usersRes.value : null,
    skillsData: skillsRes.status === "fulfilled" ? skillsRes.value : null,
    pendingVerifications:
      pendingRes.status === "fulfilled" ? pendingRes.value : [],
    verificationsError:
      pendingRes.status === "rejected"
        ? pendingRes.reason?.response?.data?.message ||
          "Unable to load verification queue."
        : "",
    groups: groupsRes.status === "fulfilled" ? groupsRes.value : [],
    aiStatus: aiRes.status === "fulfilled" ? aiRes.value : null,
  };
};
