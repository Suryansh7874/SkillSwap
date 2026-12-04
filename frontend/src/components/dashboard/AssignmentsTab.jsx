
import { useCallback, useEffect, useState } from "react";
import "./AssignmentsTab.css";
import {
  ClipboardList,
  Plus,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  Send,
  Eye,
  Lock,
  Users,
  X,
} from "lucide-react";

import {
  getMyCreatedAssignments,
  getMySubmissions,
  getAssignmentSubmissions,
  submitAssignment,
  createAssignment,
  closeAssignment,
  reviewSubmission,
} from "../../services/assignmentService";

import { getMySkills } from "../../services/skillService";

const SUBMISSION_STATUS = {
  PENDING: {
    label: "Pending Review",
    className: "pending",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved",
    className: "approved",
    icon: CheckCircle2,
  },
  REVISION_REQUESTED: {
    label: "Revision Requested",
    className: "revision",
    icon: AlertCircle,
  },
  REJECTED: {
    label: "Rejected",
    className: "rejected",
    icon: XCircle,
  },
};

const REVIEW_OPTIONS = [
  { value: "APPROVED", label: "Approve" },
  { value: "REVISION_REQUESTED", label: "Request Revision" },
  { value: "REJECTED", label: "Reject" },
];

const getAssignmentId = (assignment) =>
  assignment.assignmentId || assignment.id;

const getSubmissionId = (submission) =>
  submission.submissionId || submission.id;

const AssignmentsTab = () => {
  const [createdAssignments, setCreatedAssignments] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [skills, setSkills] = useState([]);

  const [activeView, setActiveView] = useState("received");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [assignmentSubmissions, setAssignmentSubmissions] = useState([]);
  const [showSubmissions, setShowSubmissions] = useState(false);

  const [createForm, setCreateForm] = useState({
    skillId: "",
    title: "",
    description: "",
    instructions: "",
    deadline: "",
  });

  const [submissionForm, setSubmissionForm] = useState({
    repositoryUrl: "",
    projectUrl: "",
    explanation: "",
  });

  const [reviewForm, setReviewForm] = useState({
    status: "APPROVED",
    feedback: "",
  });

  const [reviewingSubmission, setReviewingSubmission] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [created, submissions, mySkills] = await Promise.all([
        getMyCreatedAssignments(),
        getMySubmissions(),
        getMySkills(),
      ]);

      setCreatedAssignments(Array.isArray(created) ? created : []);
      setMySubmissions(Array.isArray(submissions) ? submissions : []);
      setSkills(Array.isArray(mySkills) ? mySkills : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load assignment details."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const handleCreateAssignment = async (event) => {
    event.preventDefault();
    resetMessages();

    if (!createForm.skillId) {
      setError("Please select a skill.");
      return;
    }

    if (
      createForm.deadline &&
      new Date(createForm.deadline).getTime() <= Date.now()
    ) {
      setError("The deadline must be in the future.");
      return;
    }

    setSubmitting(true);

    try {
      await createAssignment({
        skillId: createForm.skillId,
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        ...(createForm.instructions.trim()
          ? { instructions: createForm.instructions.trim() }
          : {}),
        ...(createForm.deadline
          ? { deadline: new Date(createForm.deadline).toISOString() }
          : {}),
      });

      setCreateForm({
        skillId: "",
        title: "",
        description: "",
        instructions: "",
        deadline: "",
      });

      setShowCreateForm(false);
      setSuccess("Assignment created successfully.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create assignment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitWork = async (event) => {
    event.preventDefault();
    resetMessages();

    if (
      !submissionForm.repositoryUrl.trim() &&
      !submissionForm.projectUrl.trim()
    ) {
      setError("Provide at least a repository URL or project URL.");
      return;
    }

    const urlPattern = /^https?:\/\/.+/i;

    if (
      submissionForm.repositoryUrl.trim() &&
      !urlPattern.test(submissionForm.repositoryUrl.trim())
    ) {
      setError("Enter a valid repository URL.");
      return;
    }

    if (
      submissionForm.projectUrl.trim() &&
      !urlPattern.test(submissionForm.projectUrl.trim())
    ) {
      setError("Enter a valid project URL.");
      return;
    }

    setSubmitting(true);

    try {
      await submitAssignment(getAssignmentId(selectedAssignment), {
        ...(submissionForm.repositoryUrl.trim()
          ? { repositoryUrl: submissionForm.repositoryUrl.trim() }
          : {}),
        ...(submissionForm.projectUrl.trim()
          ? { projectUrl: submissionForm.projectUrl.trim() }
          : {}),
        ...(submissionForm.explanation.trim()
          ? { explanation: submissionForm.explanation.trim() }
          : {}),
      });

      setSelectedAssignment(null);
      setSubmissionForm({
        repositoryUrl: "",
        projectUrl: "",
        explanation: "",
      });

      setSuccess("Your assignment has been submitted.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit your assignment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewSubmissions = async (assignment) => {
    resetMessages();

    try {
      const submissions = await getAssignmentSubmissions(
        getAssignmentId(assignment)
      );

      setAssignmentSubmissions(
        Array.isArray(submissions) ? submissions : []
      );
      setSelectedAssignment(assignment);
      setShowSubmissions(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load student submissions."
      );
    }
  };

  const handleCloseAssignment = async (assignmentId) => {
    if (!window.confirm("Are you sure you want to close this assignment?")) {
      return;
    }

    resetMessages();

    try {
      await closeAssignment(assignmentId);
      setSuccess("Assignment closed successfully.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to close assignment."
      );
    }
  };

  const handleReviewSubmission = async (event) => {
    event.preventDefault();
    resetMessages();

    if (reviewForm.feedback.trim().length < 3) {
      setError("Please provide feedback of at least 3 characters.");
      return;
    }

    setSubmitting(true);

    try {
      await reviewSubmission(
        getSubmissionId(reviewingSubmission),
        {
          status: reviewForm.status,
          feedback: reviewForm.feedback.trim(),
        }
      );

      setReviewingSubmission(null);
      setReviewForm({
        status: "APPROVED",
        feedback: "",
      });

      if (selectedAssignment) {
        const updated = await getAssignmentSubmissions(
          getAssignmentId(selectedAssignment)
        );
        setAssignmentSubmissions(
          Array.isArray(updated) ? updated : []
        );
      }

      await loadData();
      setSuccess("Submission reviewed successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to review submission."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openSubmitForm = (assignment) => {
    resetMessages();
    setSelectedAssignment(assignment);

    const existing = mySubmissions.find(
      (item) =>
        getAssignmentId(item.assignment || {}) ===
        getAssignmentId(assignment)
    );

    setSubmissionForm({
      repositoryUrl: existing?.repositoryUrl || "",
      projectUrl: existing?.projectUrl || "",
      explanation: existing?.explanation || "",
    });
  };

  if (loading) {
    return (
      <div className="dash-card dash-loading-card">
        <Loader2 size={22} className="as-spinner" />
        Loading assignments...
      </div>
    );
  }

  const renderSubmissionStatus = (status) => {
    const config =
      SUBMISSION_STATUS[status] || SUBMISSION_STATUS.PENDING;
    const StatusIcon = config.icon;

    return (
      <span className={`as-status ${config.className}`}>
        <StatusIcon size={14} />
        {config.label}
      </span>
    );
  };

  return (
    <div className="as-page">
      <section className="dash-card as-heading">
        <div>
          <span className="section-kicker">PRACTICE AND GROW</span>
          <h2>Assignments</h2>
          <p>
            Work on practical tasks, submit your projects, and
            help other learners improve through feedback.
          </p>
        </div>

        <div className="as-heading-icon">
          <ClipboardList size={28} />
        </div>
      </section>

      <div className="as-summary">
        <div className="dash-card as-summary-card">
          <span>Created by you</span>
          <strong>{createdAssignments.length}</strong>
        </div>
        <div className="dash-card as-summary-card">
          <span>Your submissions</span>
          <strong>{mySubmissions.length}</strong>
        </div>
        <div className="dash-card as-summary-card">
          <span>Approved work</span>
          <strong>
            {
              mySubmissions.filter(
                (item) => item.status === "APPROVED"
              ).length
            }
          </strong>
        </div>
      </div>

      {error && <div className="as-alert error">{error}</div>}
      {success && <div className="as-alert success">{success}</div>}

      <div className="as-toolbar">
        <div className="as-view-switch">
          <button
            className={activeView === "received" ? "active" : ""}
            onClick={() => {
              setActiveView("received");
              resetMessages();
            }}
          >
            My submissions
          </button>
          <button
            className={activeView === "created" ? "active" : ""}
            onClick={() => {
              setActiveView("created");
              resetMessages();
            }}
          >
            Created by me
          </button>
        </div>

        <button
          className="as-primary-btn"
          onClick={() => {
            resetMessages();
            setShowCreateForm((value) => !value);
          }}
        >
          <Plus size={16} />
          Create assignment
        </button>
      </div>

      {showCreateForm && (
        <form
          className="dash-card as-form"
          onSubmit={handleCreateAssignment}
        >
          <div className="as-form-heading">
            <div>
              <span className="section-kicker">CREATE A TASK</span>
              <h3>New assignment</h3>
            </div>
            <button
              type="button"
              className="as-icon-btn"
              onClick={() => setShowCreateForm(false)}
              aria-label="Close form"
            >
              <X size={18} />
            </button>
          </div>

          <label>
            Related skill
            <select
              value={createForm.skillId}
              onChange={(event) =>
                setCreateForm((prev) => ({
                  ...prev,
                  skillId: event.target.value,
                }))
              }
              required
            >
              <option value="">Select a skill</option>
              {skills.map((item) => {
                const skill = item.skill || item;
                const skillId =
                  item.skillId || skill.skillId;

                return (
                  <option key={skillId} value={skillId}>
                    {skill.name || "Skill"}
                  </option>
                );
              })}
            </select>
          </label>

          <label>
            Assignment title
            <input
              value={createForm.title}
              onChange={(event) =>
                setCreateForm((prev) => ({
                  ...prev,
                  title: event.target.value,
                }))
              }
              minLength={3}
              maxLength={150}
              placeholder="e.g. Build a responsive portfolio"
              required
            />
          </label>

          <label>
            Description
            <textarea
              value={createForm.description}
              onChange={(event) =>
                setCreateForm((prev) => ({
                  ...prev,
                  description: event.target.value,
                }))
              }
              minLength={10}
              maxLength={2000}
              rows={4}
              placeholder="Describe what learners need to build or complete..."
              required
            />
          </label>

          <label>
            Instructions <span>(optional)</span>
            <textarea
              value={createForm.instructions}
              onChange={(event) =>
                setCreateForm((prev) => ({
                  ...prev,
                  instructions: event.target.value,
                }))
              }
              maxLength={5000}
              rows={3}
              placeholder="Add requirements, evaluation criteria, or helpful resources..."
            />
          </label>

          <label>
            Deadline <span>(optional)</span>
            <input
              type="datetime-local"
              value={createForm.deadline}
              onChange={(event) =>
                setCreateForm((prev) => ({
                  ...prev,
                  deadline: event.target.value,
                }))
              }
            />
          </label>

          <div className="as-form-actions">
            <button
              type="button"
              className="as-secondary-btn"
              onClick={() => setShowCreateForm(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="as-primary-btn"
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 size={15} className="as-spinner" />
              ) : (
                <Plus size={16} />
              )}
              Create assignment
            </button>
          </div>
        </form>
      )}

      {activeView === "received" ? (
        <div className="as-list">
          {mySubmissions.length === 0 ? (
            <div className="dash-card as-empty">
              <ClipboardList size={34} />
              <h3>No submissions yet</h3>
              <p>
                Assignments you submit will appear here. You can
                open an assignment using its notification or shared link.
              </p>
            </div>
          ) : (
            mySubmissions.map((submission) => {
              const assignment = submission.assignment || {};
              const status = submission.status || "PENDING";
              const canResubmit = status === "REVISION_REQUESTED";

              return (
                <article
                  className="dash-card as-card"
                  key={getSubmissionId(submission)}
                >
                  <div className="as-card-top">
                    <div>
                      <span className="section-kicker">
                        {assignment.skill?.name || "ASSIGNMENT"}
                      </span>
                      <h3>{assignment.title || "Assignment"}</h3>
                    </div>
                    {renderSubmissionStatus(status)}
                  </div>

                  <p className="as-description">
                    {assignment.description}
                  </p>

                  <div className="as-links">
                    {submission.repositoryUrl && (
                      <a
                        href={submission.repositoryUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Repository <ExternalLink size={13} />
                      </a>
                    )}
                    {submission.projectUrl && (
                      <a
                        href={submission.projectUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Live project <ExternalLink size={13} />
                      </a>
                    )}
                  </div>

                  {submission.feedback && (
                    <div className="as-feedback">
                      <strong>Reviewer feedback</strong>
                      <p>{submission.feedback}</p>
                    </div>
                  )}

                  <div className="as-card-footer">
                    <small>
                      Submitted{" "}
                      {submission.createdAt
                        ? new Date(
                            submission.createdAt
                          ).toLocaleDateString()
                        : "recently"}
                    </small>

                    {canResubmit && (
                      <button
                        className="as-secondary-btn"
                        onClick={() => openSubmitForm(assignment)}
                      >
                        <RefreshCw size={14} />
                        Resubmit work
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : (
        <div className="as-list">
          {createdAssignments.length === 0 ? (
            <div className="dash-card as-empty">
              <ClipboardList size={34} />
              <h3>You haven't created an assignment</h3>
              <p>
                Create a practical task related to one of your
                skills to help other learners practice.
              </p>
            </div>
          ) : (
            createdAssignments.map((assignment) => (
              <article
                className="dash-card as-card"
                key={getAssignmentId(assignment)}
              >
                <div className="as-card-top">
                  <div>
                    <span className="section-kicker">
                      {assignment.skill?.name || "ASSIGNMENT"}
                    </span>
                    <h3>{assignment.title}</h3>
                  </div>
                  <span
                    className={`as-status ${
                      assignment.status === "ACTIVE"
                        ? "approved"
                        : "rejected"
                    }`}
                  >
                    {assignment.status || "ACTIVE"}
                  </span>
                </div>

                <p className="as-description">
                  {assignment.description}
                </p>

                <div className="as-card-footer">
                  <small>
                    <Users size={14} />{" "}
                    {assignment._count?.submissions ?? 0} submissions
                  </small>

                  <div className="as-card-actions">
                    <button
                      className="as-secondary-btn"
                      onClick={() =>
                        handleViewSubmissions(assignment)
                      }
                    >
                      <Eye size={14} />
                      View submissions
                    </button>

                    {assignment.status === "ACTIVE" && (
                      <button
                        className="as-secondary-btn"
                        onClick={() =>
                          handleCloseAssignment(
                            getAssignmentId(assignment)
                          )
                        }
                      >
                        <Lock size={14} />
                        Close
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {selectedAssignment && !showSubmissions && (
        <div className="as-modal-backdrop">
          <form
            className="dash-card as-modal"
            onSubmit={handleSubmitWork}
          >
            <div className="as-form-heading">
              <div>
                <span className="section-kicker">
                  SUBMIT YOUR WORK
                </span>
                <h3>{selectedAssignment.title}</h3>
              </div>
              <button
                type="button"
                className="as-icon-btn"
                onClick={() => setSelectedAssignment(null)}
                aria-label="Close submission form"
              >
                <X size={18} />
              </button>
            </div>

            <label>
              GitHub repository URL
              <input
                type="url"
                value={submissionForm.repositoryUrl}
                onChange={(event) =>
                  setSubmissionForm((prev) => ({
                    ...prev,
                    repositoryUrl: event.target.value,
                  }))
                }
                placeholder="https://github.com/username/project"
              />
            </label>

            <label>
              Live project URL
              <input
                type="url"
                value={submissionForm.projectUrl}
                onChange={(event) =>
                  setSubmissionForm((prev) => ({
                    ...prev,
                    projectUrl: event.target.value,
                  }))
                }
                placeholder="https://your-project.com"
              />
            </label>

            <label>
              Explanation <span>(optional)</span>
              <textarea
                value={submissionForm.explanation}
                onChange={(event) =>
                  setSubmissionForm((prev) => ({
                    ...prev,
                    explanation: event.target.value,
                  }))
                }
                maxLength={2000}
                rows={4}
                placeholder="Briefly explain your approach and what you completed..."
              />
            </label>

            <p className="as-info">
              At least one repository or live project URL is required.
            </p>

            <div className="as-form-actions">
              <button
                type="button"
                className="as-secondary-btn"
                onClick={() => setSelectedAssignment(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="as-primary-btn"
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 size={15} className="as-spinner" />
                ) : (
                  <Send size={15} />
                )}
                Submit work
              </button>
            </div>
          </form>
        </div>
      )}

      {showSubmissions && (
        <div className="as-modal-backdrop">
          <div className="dash-card as-modal as-submissions-modal">
            <div className="as-form-heading">
              <div>
                <span className="section-kicker">
                  LEARNER SUBMISSIONS
                </span>
                <h3>{selectedAssignment?.title}</h3>
              </div>
              <button
                type="button"
                className="as-icon-btn"
                onClick={() => {
                  setShowSubmissions(false);
                  setSelectedAssignment(null);
                  setReviewingSubmission(null);
                }}
                aria-label="Close submissions"
              >
                <X size={18} />
              </button>
            </div>

            {assignmentSubmissions.length === 0 ? (
              <div className="as-empty">
                <Users size={30} />
                <p>No learners have submitted this assignment yet.</p>
              </div>
            ) : (
              <div className="as-submission-list">
                {assignmentSubmissions.map((submission) => (
                  <article
                    className="as-student-submission"
                    key={getSubmissionId(submission)}
                  >
                    <div className="as-card-top">
                      <div>
                        <h4>
                          {submission.user?.name || "Learner"}
                        </h4>
                        <small>
                          {submission.user?.email || ""}
                        </small>
                      </div>
                      {renderSubmissionStatus(submission.status)}
                    </div>

                    <div className="as-links">
                      {submission.repositoryUrl && (
                        <a
                          href={submission.repositoryUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Repository <ExternalLink size={13} />
                        </a>
                      )}
                      {submission.projectUrl && (
                        <a
                          href={submission.projectUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Live project <ExternalLink size={13} />
                        </a>
                      )}
                    </div>

                    {submission.explanation && (
                      <p className="as-description">
                        {submission.explanation}
                      </p>
                    )}

                    {submission.feedback && (
                      <div className="as-feedback">
                        <strong>Previous feedback</strong>
                        <p>{submission.feedback}</p>
                      </div>
                    )}

                    {submission.status === "PENDING" && (
                      <button
                        className="as-primary-btn"
                        onClick={() => {
                          setReviewingSubmission(submission);
                          setReviewForm({
                            status: "APPROVED",
                            feedback: "",
                          });
                        }}
                      >
                        Review submission
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}

            {reviewingSubmission && (
              <form
                className="as-review-form"
                onSubmit={handleReviewSubmission}
              >
                <div className="as-form-heading">
                  <h4>Review learner work</h4>
                  <button
                    type="button"
                    className="as-icon-btn"
                    onClick={() => setReviewingSubmission(null)}
                    aria-label="Cancel review"
                  >
                    <X size={16} />
                  </button>
                </div>

                <label>
                  Decision
                  <select
                    value={reviewForm.status}
                    onChange={(event) =>
                      setReviewForm((prev) => ({
                        ...prev,
                        status: event.target.value,
                      }))
                    }
                  >
                    {REVIEW_OPTIONS.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Feedback
                  <textarea
                    value={reviewForm.feedback}
                    onChange={(event) =>
                      setReviewForm((prev) => ({
                        ...prev,
                        feedback: event.target.value,
                      }))
                    }
                    minLength={3}
                    maxLength={2000}
                    rows={3}
                    placeholder="Share clear and constructive feedback..."
                    required
                  />
                </label>

                <button
                  type="submit"
                  className="as-primary-btn"
                  disabled={submitting}
                >
                  {submitting ? (
                    <Loader2 size={15} className="as-spinner" />
                  ) : (
                    <CheckCircle2 size={15} />
                  )}
                  Submit review
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AssignmentsTab;
