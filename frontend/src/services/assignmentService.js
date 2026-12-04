
import api from "./api";

// Get assignments created by the current user
export const getMyCreatedAssignments = async () => {
  const response = await api.get("/api/assignments/my-created");
  return response.data.data || [];
};

// Get assignments submitted by the current user
export const getMySubmissions = async () => {
  const response = await api.get("/api/assignments/my-submissions");
  return response.data.data || [];
};

// Get a specific assignment by ID
export const getAssignmentById = async (assignmentId) => {
  const response = await api.get(`/api/assignments/${assignmentId}`);
  return response.data.data;
};

// Submit work for an assignment
export const submitAssignment = async (assignmentId, submissionData) => {
  const response = await api.post(
    `/api/assignments/${assignmentId}/submit`,
    submissionData
  );

  return response.data.data;
};

// Create an assignment
export const createAssignment = async (assignmentData) => {
  const response = await api.post(
    "/api/assignments",
    assignmentData
  );

  return response.data.data;
};

// Close an assignment
export const closeAssignment = async (assignmentId) => {
  const response = await api.patch(
    `/api/assignments/${assignmentId}/close`
  );

  return response.data.data;
};

// Get submissions for an assignment created by the current user
export const getAssignmentSubmissions = async (assignmentId) => {
  const response = await api.get(
    `/api/assignments/${assignmentId}/submissions`
  );

  return response.data.data || [];
};

// Review a student's submission
export const reviewSubmission = async (submissionId, reviewData) => {
  const response = await api.patch(
    `/api/assignments/submissions/${submissionId}/review`,
    reviewData
  );

  return response.data.data;
};
