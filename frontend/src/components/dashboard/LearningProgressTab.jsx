
import { useCallback, useEffect, useState } from "react";
import "./LearningProgressTab.css";
import {
  Target,
  Plus,
  Loader2,
  RefreshCw,
  Trash2,
  CheckCircle2,
  Clock,
  TrendingUp,
  History,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";

import {
  getMyProgress,
  createProgress,
  updateProgress,
  deleteProgress,
  addMilestone,
  completeMilestone,
  getProgressHistory,
} from "../../services/progressService";

import { getMySkills } from "../../services/skillService";

const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

const LearningProgressTab = () => {
  const [goals, setGoals] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showGoalForm, setShowGoalForm] = useState(false);
  const [expandedGoal, setExpandedGoal] = useState(null);
  const [history, setHistory] = useState({});
  const [showHistory, setShowHistory] = useState({});

  const [goalForm, setGoalForm] = useState({
    skillId: "",
    learningGoal: "",
    currentLevel: "BEGINNER",
    targetLevel: "INTERMEDIATE",
    targetDate: "",
  });

  const [editingGoal, setEditingGoal] = useState(null);

  const [milestoneForm, setMilestoneForm] = useState({
    title: "",
    description: "",
  });

  const [milestoneGoalId, setMilestoneGoalId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [myGoals, mySkills] = await Promise.all([
        getMyProgress(),
        getMySkills(),
      ]);

      setGoals(Array.isArray(myGoals) ? myGoals : []);
      setSkills(Array.isArray(mySkills) ? mySkills : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your learning progress."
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

  const getGoalId = (goal) => goal.progressId || goal.id;

  const getSkillId = (item) =>
    item.skillId || item.skill?.skillId;

  const getSkillName = (item) =>
    item.skill?.name || item.name || "Unnamed skill";

  const handleGoalSubmit = async (event) => {
    event.preventDefault();
    resetMessages();

    if (goalForm.learningGoal.trim().length < 5) {
      setError("Your learning goal must contain at least 5 characters.");
      return;
    }

    if (!editingGoal && !goalForm.skillId) {
      setError("Please select a skill.");
      return;
    }

    setSaving(true);

    try {
      if (editingGoal) {
        await updateProgress(getGoalId(editingGoal), {
          learningGoal: goalForm.learningGoal.trim(),
          currentLevel: goalForm.currentLevel,
          targetLevel: goalForm.targetLevel,
          targetDate: goalForm.targetDate
            ? new Date(goalForm.targetDate).toISOString()
            : null,
          note: "Learning goal details updated",
        });

        setSuccess("Learning goal updated successfully.");
      } else {
        await createProgress({
          skillId: goalForm.skillId,
          learningGoal: goalForm.learningGoal.trim(),
          currentLevel: goalForm.currentLevel,
          targetLevel: goalForm.targetLevel,
          ...(goalForm.targetDate
            ? {
                targetDate: new Date(
                  goalForm.targetDate
                ).toISOString(),
              }
            : {}),
        });

        setSuccess("Learning goal created successfully.");
      }

      setGoalForm({
        skillId: "",
        learningGoal: "",
        currentLevel: "BEGINNER",
        targetLevel: "INTERMEDIATE",
        targetDate: "",
      });

      setEditingGoal(null);
      setShowGoalForm(false);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save your learning goal."
      );
    } finally {
      setSaving(false);
    }
  };

  const openEditForm = (goal) => {
    resetMessages();
    setEditingGoal(goal);

    setGoalForm({
      skillId: goal.skillId || goal.skill?.skillId || "",
      learningGoal: goal.learningGoal || "",
      currentLevel: goal.currentLevel || "BEGINNER",
      targetLevel: goal.targetLevel || "INTERMEDIATE",
      targetDate: goal.targetDate
        ? new Date(goal.targetDate).toISOString().slice(0, 16)
        : "",
    });

    setShowGoalForm(true);
  };

  const handleDeleteGoal = async (goal) => {
    if (!window.confirm("Delete this learning goal and its progress history?")) {
      return;
    }

    resetMessages();

    try {
      await deleteProgress(getGoalId(goal));
      setSuccess("Learning goal deleted.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete this learning goal."
      );
    }
  };

  const handleProgressChange = async (goal, value) => {
    const percentage = Number(value);

    resetMessages();
    setSaving(true);

    try {
      await updateProgress(getGoalId(goal), {
        progressPercentage: percentage,
        note: `Progress updated to ${percentage}%`,
      });

      setSuccess("Progress updated.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update progress."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddMilestone = async (event) => {
    event.preventDefault();
    resetMessages();

    if (milestoneForm.title.trim().length < 2) {
      setError("Milestone title must contain at least 2 characters.");
      return;
    }

    setSaving(true);

    try {
      await addMilestone(milestoneGoalId, {
        title: milestoneForm.title.trim(),
        ...(milestoneForm.description.trim()
          ? { description: milestoneForm.description.trim() }
          : {}),
      });

      setMilestoneForm({ title: "", description: "" });
      setMilestoneGoalId(null);
      setSuccess("Milestone added.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to add milestone."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteMilestone = async (milestoneId) => {
    resetMessages();
    setSaving(true);

    try {
      await completeMilestone(milestoneId);
      setSuccess("Milestone marked as completed.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to complete milestone."
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleHistory = async (goal) => {
    const id = getGoalId(goal);

    if (showHistory[id]) {
      setShowHistory((prev) => ({ ...prev, [id]: false }));
      return;
    }

    try {
      const records = await getProgressHistory(id);
      setHistory((prev) => ({ ...prev, [id]: records }));
      setShowHistory((prev) => ({ ...prev, [id]: true }));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load progress history."
      );
    }
  };

  if (loading) {
    return (
      <div className="dash-card dash-loading-card">
        <Loader2 size={22} className="lp-spinner" />
        Loading learning progress...
      </div>
    );
  }

  const totalGoals = goals.length;

  const completedGoals = goals.filter(
    (goal) => goal.status === "COMPLETED"
  ).length;

  const averageProgress = totalGoals
    ? Math.round(
        goals.reduce(
          (total, goal) => total + (goal.progressPercentage || 0),
          0
        ) / totalGoals
      )
    : 0;

  return (
    <div className="lp-page">
      <section className="dash-card lp-heading">
        <div>
          <span className="section-kicker">YOUR LEARNING JOURNEY</span>
          <h2>Learning Progress</h2>
          <p>
            Set goals, track your growth, and celebrate every
            milestone along the way.
          </p>
        </div>

        <div className="lp-heading-icon">
          <Target size={28} />
        </div>
      </section>

      <div className="lp-summary">
        <div className="dash-card lp-summary-card">
          <span>Learning goals</span>
          <strong>{totalGoals}</strong>
        </div>

        <div className="dash-card lp-summary-card">
          <span>Completed goals</span>
          <strong>{completedGoals}</strong>
        </div>

        <div className="dash-card lp-summary-card">
          <span>Average progress</span>
          <strong>{averageProgress}%</strong>
        </div>
      </div>

      {error && <div className="lp-alert error">{error}</div>}
      {success && <div className="lp-alert success">{success}</div>}

      <div className="lp-toolbar">
        <div>
          <h3>Your learning goals</h3>
          <p>Monitor your progress and manage your milestones.</p>
        </div>

        <div className="lp-toolbar-actions">
          <button
            className="lp-icon-btn"
            onClick={loadData}
            aria-label="Refresh progress"
          >
            <RefreshCw size={16} />
          </button>

          <button
            className="lp-primary-btn"
            onClick={() => {
              resetMessages();
              setEditingGoal(null);
              setGoalForm({
                skillId: "",
                learningGoal: "",
                currentLevel: "BEGINNER",
                targetLevel: "INTERMEDIATE",
                targetDate: "",
              });
              setShowGoalForm((value) => !value);
            }}
          >
            <Plus size={16} />
            Create learning goal
          </button>
        </div>
      </div>

      {showGoalForm && (
        <form
          className="dash-card lp-form"
          onSubmit={handleGoalSubmit}
        >
          <div className="lp-form-heading">
            <div>
              <span className="section-kicker">
                {editingGoal ? "UPDATE YOUR PLAN" : "SET A NEW TARGET"}
              </span>
              <h3>
                {editingGoal ? "Edit learning goal" : "New learning goal"}
              </h3>
            </div>

            <button
              type="button"
              className="lp-icon-btn"
              onClick={() => {
                setShowGoalForm(false);
                setEditingGoal(null);
              }}
              aria-label="Close form"
            >
              <X size={18} />
            </button>
          </div>

          {!editingGoal && (
            <label>
              Skill
              <select
                value={goalForm.skillId}
                onChange={(event) =>
                  setGoalForm((prev) => ({
                    ...prev,
                    skillId: event.target.value,
                  }))
                }
                required
              >
                <option value="">Choose a skill</option>
                {skills.map((item) => {
                  const skillId = getSkillId(item);

                  return (
                    <option key={skillId} value={skillId}>
                      {getSkillName(item)}
                    </option>
                  );
                })}
              </select>
            </label>
          )}

          <label>
            What do you want to achieve?
            <textarea
              value={goalForm.learningGoal}
              onChange={(event) =>
                setGoalForm((prev) => ({
                  ...prev,
                  learningGoal: event.target.value,
                }))
              }
              minLength={5}
              maxLength={500}
              rows={3}
              placeholder="e.g. Build responsive web applications using React..."
              required
            />
          </label>

          <div className="lp-form-grid">
            <label>
              Current level
              <select
                value={goalForm.currentLevel}
                onChange={(event) =>
                  setGoalForm((prev) => ({
                    ...prev,
                    currentLevel: event.target.value,
                  }))
                }
              >
                {LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level.charAt(0) + level.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Target level
              <select
                value={goalForm.targetLevel}
                onChange={(event) =>
                  setGoalForm((prev) => ({
                    ...prev,
                    targetLevel: event.target.value,
                  }))
                }
              >
                {LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level.charAt(0) + level.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Target completion date <span>(optional)</span>
            <input
              type="datetime-local"
              value={goalForm.targetDate}
              onChange={(event) =>
                setGoalForm((prev) => ({
                  ...prev,
                  targetDate: event.target.value,
                }))
              }
            />
          </label>

          <div className="lp-form-actions">
            <button
              type="button"
              className="lp-secondary-btn"
              onClick={() => {
                setShowGoalForm(false);
                setEditingGoal(null);
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="lp-primary-btn"
              disabled={saving}
            >
              {saving ? (
                <Loader2 size={15} className="lp-spinner" />
              ) : (
                <CheckCircle2 size={15} />
              )}
              {editingGoal ? "Save changes" : "Create goal"}
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="dash-card lp-empty">
          <Target size={36} />
          <h3>No learning goals yet</h3>
          <p>
            Create your first learning goal to start tracking
            your progress.
          </p>

          <button
            className="lp-primary-btn"
            onClick={() => setShowGoalForm(true)}
          >
            <Plus size={16} />
            Create your first goal
          </button>
        </div>
      ) : (
        <div className="lp-list">
          {goals.map((goal) => {
            const id = getGoalId(goal);
            const percentage = goal.progressPercentage || 0;
            const milestones = goal.milestones || [];
            const completedMilestones = milestones.filter(
              (item) => item.status === "COMPLETED"
            ).length;

            return (
              <article className="dash-card lp-goal-card" key={id}>
                <div className="lp-goal-top">
                  <div>
                    <span className="section-kicker">
                      {goal.skill?.name || "LEARNING GOAL"}
                    </span>
                    <h3>{goal.learningGoal}</h3>
                  </div>

                  <span className={`lp-status ${goal.status || "NOT_STARTED"}`}>
                    {String(goal.status || "NOT_STARTED").replaceAll("_", " ")}
                  </span>
                </div>

                <div className="lp-levels">
                  <span>
                    Current: <strong>{goal.currentLevel || "BEGINNER"}</strong>
                  </span>
                  <span>
                    Target: <strong>{goal.targetLevel || "INTERMEDIATE"}</strong>
                  </span>
                </div>

                <div className="lp-progress-info">
                  <span>Overall progress</span>
                  <strong>{percentage}%</strong>
                </div>

                <div
                  className="lp-progress-track"
                  role="progressbar"
                  aria-valuenow={percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="lp-progress-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <div className="lp-progress-controls">
                  <label>
                    Update progress
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={percentage}
                      disabled={saving || percentage === 100}
                      onChange={(event) => {
                        const value = Number(event.target.value);
                        setGoals((prev) =>
                          prev.map((item) =>
                            getGoalId(item) === id
                              ? { ...item, progressPercentage: value }
                              : item
                          )
                        );
                      }}
                      onMouseUp={(event) =>
                        handleProgressChange(goal, event.currentTarget.value)
                      }
                      onTouchEnd={(event) =>
                        handleProgressChange(goal, event.currentTarget.value)
                      }
                    />
                  </label>
                  <small>
                    {percentage === 100
                      ? "Goal completed"
                      : "Move the slider to update your progress"}
                  </small>
                </div>

                {goal.targetDate && (
                  <div className="lp-deadline">
                    <Clock size={14} />
                    Target date:{" "}
                    {new Date(goal.targetDate).toLocaleDateString()}
                  </div>
                )}

                <div className="lp-milestones">
                  <div className="lp-section-heading">
                    <div>
                      <h4>Milestones</h4>
                      <small>
                        {completedMilestones}/{milestones.length} completed
                      </small>
                    </div>

                    <button
                      className="lp-secondary-btn"
                      onClick={() => {
                        setMilestoneGoalId(id);
                        setMilestoneForm({
                          title: "",
                          description: "",
                        });
                      }}
                    >
                      <Plus size={14} />
                      Add milestone
                    </button>
                  </div>

                  {milestones.length === 0 ? (
                    <p className="lp-muted">
                      No milestones added yet.
                    </p>
                  ) : (
                    milestones.map((milestone) => (
                      <div
                        className="lp-milestone"
                        key={milestone.milestoneId || milestone.id}
                      >
                        <div>
                          <strong>{milestone.title}</strong>
                          {milestone.description && (
                            <p>{milestone.description}</p>
                          )}
                        </div>

                        {milestone.status === "COMPLETED" ? (
                          <span className="lp-completed-label">
                            <CheckCircle2 size={15} />
                            Completed
                          </span>
                        ) : (
                          <button
                            className="lp-icon-btn"
                            onClick={() =>
                              handleCompleteMilestone(
                                milestone.milestoneId || milestone.id
                              )
                            }
                            disabled={saving}
                            title="Mark milestone complete"
                          >
                            <CheckCircle2 size={17} />
                          </button>
                        )}
                      </div>
                    ))
                  )}

                  {milestoneGoalId === id && (
                    <form
                      className="lp-milestone-form"
                      onSubmit={handleAddMilestone}
                    >
                      <label>
                        Milestone title
                        <input
                          value={milestoneForm.title}
                          onChange={(event) =>
                            setMilestoneForm((prev) => ({
                              ...prev,
                              title: event.target.value,
                            }))
                          }
                          minLength={2}
                          maxLength={150}
                          placeholder="e.g. Complete React fundamentals"
                          required
                        />
                      </label>

                      <label>
                        Description <span>(optional)</span>
                        <textarea
                          value={milestoneForm.description}
                          onChange={(event) =>
                            setMilestoneForm((prev) => ({
                              ...prev,
                              description: event.target.value,
                            }))
                          }
                          maxLength={500}
                          rows={2}
                          placeholder="Add details..."
                        />
                      </label>

                      <div className="lp-form-actions">
                        <button
                          type="button"
                          className="lp-secondary-btn"
                          onClick={() => setMilestoneGoalId(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="lp-primary-btn"
                          disabled={saving}
                        >
                          <Plus size={14} />
                          Add milestone
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                <div className="lp-goal-footer">
                  <div className="lp-goal-actions">
                    <button
                      className="lp-secondary-btn"
                      onClick={() => openEditForm(goal)}
                    >
                      Edit goal
                    </button>

                    <button
                      className="lp-secondary-btn"
                      onClick={() => toggleHistory(goal)}
                    >
                      <History size={14} />
                      {showHistory[id] ? "Hide history" : "View history"}
                      {showHistory[id] ? (
                        <ChevronUp size={14} />
                      ) : (
                        <ChevronDown size={14} />
                      )}
                    </button>

                    <button
                      className="lp-danger-btn"
                      onClick={() => handleDeleteGoal(goal)}
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>

                {showHistory[id] && (
                  <div className="lp-history">
                    <h4>Progress history</h4>

                    {history[id]?.length ? (
                      history[id].map((record) => (
                        <div
                          className="lp-history-item"
                          key={record.historyId || record.id}
                        >
                          <div>
                            <strong>
                              {record.progressPercentage}%
                            </strong>
                            <p>{record.note || "Progress updated"}</p>
                          </div>
                          <small>
                            {record.createdAt
                              ? new Date(record.createdAt).toLocaleString()
                              : ""}
                          </small>
                        </div>
                      ))
                    ) : (
                      <p className="lp-muted">
                        No progress history available.
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LearningProgressTab;
