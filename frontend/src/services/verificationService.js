
import api from "./api";

// Submit a skill verification request
export const createVerification = async (verificationData) => {
  const response = await api.post(
    "/api/verifications",
    verificationData
  );

  return response.data.data;
};

// Get verification requests submitted by the current user
export const getMyVerifications = async () => {
  const response = await api.get("/api/verifications/my");

  return response.data.data || [];
};

// Get verified skills for a user
export const getVerifiedSkills = async (userId) => {
  const response = await api.get(
    `/api/verifications/verified/${userId}`
  );

  return response.data.data || [];
};

// Get endorsements for a particular skill
export const getSkillEndorsements = async (userId, skillId) => {
  const response = await api.get(
    `/api/verifications/endorsements/${userId}/${skillId}`
  );

  return response.data.data || [];
};

// Endorse another user's skill
export const endorseSkill = async (endorsementData) => {
  const response = await api.post(
    "/api/verifications/endorsements",
    endorsementData
  );

  return response.data.data;
};
