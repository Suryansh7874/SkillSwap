import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock3,
  Compass,
  Layers,
  Loader2,
  Map as MapIcon,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  UserPlus,
  Users,
  Wand2,
} from "lucide-react";
import {
  generateLearningRoadmap,
  getAIStatus,
  getMyLearningProgress,
  getPersonalizedRecommendations,
  getSmartMatches,
  getSmartSessionRecommendations,
  requestJoinGroup,
  saveLearningRoadmap,
  toggleRoadmapMilestone,
} from "../../services/aiService";
import { sendConnectionRequest } from "../../services/connectionService";
import "./AICoachTab.css";

const AI_SUBTABS = [
  { id: "matches", label: "Smart Skill Matching", icon: Sparkles },
  { id: "recommendations", label: "For You", icon: Compass },
  { id: "roadmap", label: "Roadmap Generator", icon: MapIcon },
  { id: "sessions", label: "Smart Sessions", icon: CalendarClock },
];

const SUGGESTED_ROADMAP_SKILLS = [
  "React",
  "Node.js",
  "Python",
  "Machine Learning",
  "UI/UX Design",
  "JavaScript",
  "TypeScript",
  "Public Speaking",
];

const formatSlotDateTime = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  return date.toLocaleString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

export default function AICoachTab({
  skills = [],
  section = "matches",
  onSectionChange,
  onInspectPeer,
  onNavigateTab,
  onAddLearningSkill,
  onQuickScheduleSession,
  onConnectionsChanged,
}) {
  const setSection = useCallback(
    (nextSection) => {
      if (onSectionChange) onSectionChange(nextSection);
    },
    [onSectionChange]
  );
  const [aiStatus, setAiStatus] = useState(null);

  // 1. Smart Skill Matching state
  const [matchFilter, setMatchFilter] = useState("ALL");
  const [matches, setMatches] = useState([]);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [matchesError, setMatchesError] = useState("");
  const [connectingIds, setConnectingIds] = useState({});
  const [sentIds, setSentIds] = useState({});

  // 2. Personalized Recommendations state
  const [recommendations, setRecommendations] = useState(null);
  const [recsLoading, setRecsLoading] = useState(true);
  const [recsError, setRecsError] = useState("");
  const [addingSkillName, setAddingSkillName] = useState("");
  const [addedSkills, setAddedSkills] = useState({});
  const [joiningGroupId, setJoiningGroupId] = useState("");
  const [joinedGroupIds, setJoinedGroupIds] = useState({});

  // 3. Learning Roadmap Generator state
  const learnSkills = skills.filter((s) => s.skillType === "LEARN");
  const [roadmapForm, setRoadmapForm] = useState({
    skillName: learnSkills[0]?.skill?.name || "React",
    currentLevel: learnSkills[0]?.proficiency || "BEGINNER",
    targetLevel: "INTERMEDIATE",
    weeklyHours: 5,
    targetWeeks: 6,
    goal: "",
  });
  const [generatedRoadmap, setGeneratedRoadmap] = useState(null);
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [savingRoadmap, setSavingRoadmap] = useState(false);
  const [roadmapSavedMsg, setRoadmapSavedMsg] = useState("");
  const [roadmapError, setRoadmapError] = useState("");
  const [savedProgressList, setSavedProgressList] = useState([]);
  const [progressLoading, setProgressLoading] = useState(true);
  const [togglingMilestoneId, setTogglingMilestoneId] = useState("");

  // 4. Smart Session Recommendations state
  const [sessionRecs, setSessionRecs] = useState(null);
  const [sessionRecsLoading, setSessionRecsLoading] = useState(true);
  const [sessionRecsError, setSessionRecsError] = useState("");

  const loadSmartMatches = useCallback(async (typeFilter) => {
    setMatchesLoading(true);
    setMatchesError("");
    try {
      const res = await getSmartMatches({ type: typeFilter });
      setMatches(res.data || []);
    } catch (err) {
      setMatchesError(
        err.response?.data?.message || "Failed to load smart skill matches."
      );
    } finally {
      setMatchesLoading(false);
    }
  }, []);

  const loadRecommendations = useCallback(async () => {
    setRecsLoading(true);
    setRecsError("");
    try {
      const data = await getPersonalizedRecommendations();
      setRecommendations(data);
    } catch (err) {
      setRecsError(
        err.response?.data?.message ||
          "Failed to load personalized recommendations."
      );
    } finally {
      setRecsLoading(false);
    }
  }, []);

  const loadSavedProgress = useCallback(async () => {
    setProgressLoading(true);
    try {
      const list = await getMyLearningProgress();
      setSavedProgressList(list);
    } catch {
      setSavedProgressList([]);
    } finally {
      setProgressLoading(false);
    }
  }, []);

  const loadSessionRecs = useCallback(async () => {
    setSessionRecsLoading(true);
    setSessionRecsError("");
    try {
      const data = await getSmartSessionRecommendations();
      setSessionRecs(data);
    } catch (err) {
      setSessionRecsError(
        err.response?.data?.message ||
          "Failed to load smart session recommendations."
      );
    } finally {
      setSessionRecsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getAIStatus()
      .then((data) => {
        if (active) setAiStatus(data);
      })
      .catch(() => {
        if (active) setAiStatus({ configured: false, provider: "local-engine" });
      });

    getPersonalizedRecommendations()
      .then((data) => {
        if (active) {
          setRecsError("");
          setRecommendations(data);
        }
      })
      .catch((err) => {
        if (active) {
          setRecsError(
            err.response?.data?.message ||
              "Failed to load personalized recommendations."
          );
        }
      })
      .finally(() => {
        if (active) setRecsLoading(false);
      });

    getMyLearningProgress()
      .then((list) => {
        if (active) setSavedProgressList(list);
      })
      .catch(() => {
        if (active) setSavedProgressList([]);
      })
      .finally(() => {
        if (active) setProgressLoading(false);
      });

    getSmartSessionRecommendations()
      .then((data) => {
        if (active) {
          setSessionRecsError("");
          setSessionRecs(data);
        }
      })
      .catch((err) => {
        if (active) {
          setSessionRecsError(
            err.response?.data?.message ||
              "Failed to load smart session recommendations."
          );
        }
      })
      .finally(() => {
        if (active) setSessionRecsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    getSmartMatches({ type: matchFilter })
      .then((res) => {
        if (active) {
          setMatchesError("");
          setMatches(res.data || []);
        }
      })
      .catch((err) => {
        if (active) {
          setMatchesError(
            err.response?.data?.message || "Failed to load smart skill matches."
          );
        }
      })
      .finally(() => {
        if (active) setMatchesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [matchFilter]);

  const handleConnect = async (receiverId) => {
    if (!receiverId || connectingIds[receiverId]) return;
    setConnectingIds((prev) => ({ ...prev, [receiverId]: true }));
    try {
      await sendConnectionRequest(receiverId);
      setSentIds((prev) => ({ ...prev, [receiverId]: true }));
      if (onConnectionsChanged) onConnectionsChanged();
    } catch (err) {
      setMatchesError(
        err.response?.data?.message || "Unable to send connection request."
      );
    } finally {
      setConnectingIds((prev) => ({ ...prev, [receiverId]: false }));
    }
  };

  const handleAddRecommendedSkill = async (skill) => {
    if (!onAddLearningSkill || addingSkillName) return;
    setAddingSkillName(skill.name);
    try {
      await onAddLearningSkill({
        name: skill.name,
        category: skill.category,
        skillType: "LEARN",
        proficiency: "BEGINNER",
      });
      setAddedSkills((prev) => ({ ...prev, [skill.name]: true }));
      loadSmartMatches(matchFilter);
    } catch (err) {
      setRecsError(
        err.response?.data?.message || `Could not add ${skill.name}.`
      );
    } finally {
      setAddingSkillName("");
    }
  };

  const handleJoinGroup = async (groupId) => {
    if (!groupId || joiningGroupId) return;
    setJoiningGroupId(groupId);
    try {
      await requestJoinGroup(groupId);
      setJoinedGroupIds((prev) => ({ ...prev, [groupId]: true }));
    } catch (err) {
      setRecsError(
        err.response?.data?.message || "Could not send group join request."
      );
    } finally {
      setJoiningGroupId("");
    }
  };

  const handleGenerateRoadmap = async (e, overrideSkillName = null) => {
    if (e) e.preventDefault();
    const skillName = (overrideSkillName || roadmapForm.skillName).trim();
    if (skillName.length < 2) {
      setRoadmapError("Please enter a skill name (at least 2 characters).");
      return;
    }

    setRoadmapError("");
    setRoadmapSavedMsg("");
    setGeneratingRoadmap(true);

    try {
      const data = await generateLearningRoadmap({
        skillName,
        currentLevel: roadmapForm.currentLevel,
        targetLevel: roadmapForm.targetLevel,
        weeklyHours: Number(roadmapForm.weeklyHours) || 5,
        targetWeeks: Number(roadmapForm.targetWeeks) || 6,
        goal: roadmapForm.goal.trim() || undefined,
      });
      setGeneratedRoadmap(data);
    } catch (err) {
      setRoadmapError(
        err.response?.data?.message || "Failed to generate learning roadmap."
      );
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  const handleSaveRoadmap = async () => {
    if (!generatedRoadmap || savingRoadmap) return;
    setSavingRoadmap(true);
    setRoadmapError("");
    setRoadmapSavedMsg("");

    const flatMilestones = generatedRoadmap.phases.flatMap((phase) =>
      phase.milestones.map((m) => ({
        title: `Phase ${phase.phaseNumber}: ${m.title}`.slice(0, 150),
        description: `${m.description} Deliverable: ${m.deliverable}`.slice(
          0,
          500
        ),
      }))
    );

    try {
      await saveLearningRoadmap({
        skillName: generatedRoadmap.skillName,
        learningGoal: generatedRoadmap.goal,
        currentLevel: generatedRoadmap.currentLevel,
        targetLevel: generatedRoadmap.targetLevel,
        estimatedWeeks: generatedRoadmap.estimatedWeeks,
        milestones: flatMilestones,
      });
      setRoadmapSavedMsg(
        `Saved "${generatedRoadmap.skillName}" roadmap with ${flatMilestones.length} milestones to your tracker!`
      );
      await loadSavedProgress();
    } catch (err) {
      setRoadmapError(
        err.response?.data?.message || "Failed to save roadmap."
      );
    } finally {
      setSavingRoadmap(false);
    }
  };

  const handleToggleMilestone = async (milestoneId) => {
    if (togglingMilestoneId) return;
    setTogglingMilestoneId(milestoneId);
    try {
      const updated = await toggleRoadmapMilestone(milestoneId);
      setSavedProgressList((prev) =>
        prev.map((p) => (p.progressId === updated.progressId ? updated : p))
      );
    } catch (err) {
      setRoadmapError(
        err.response?.data?.message || "Could not update milestone."
      );
    } finally {
      setTogglingMilestoneId("");
    }
  };

  const jumpToRoadmapForSkill = (skillName) => {
    setRoadmapForm((prev) => ({
      ...prev,
      skillName,
      goal: `Master ${skillName} through structured milestones and peer swaps`,
    }));
    setSection("roadmap");
    handleGenerateRoadmap(null, skillName);
  };

  const providerLabel =
    aiStatus?.provider === "gemini"
      ? "Gemini AI Active"
      : aiStatus?.provider === "openai"
        ? "OpenAI Active"
        : "Smart Local AI Engine";

  return (
    <div className="ai-hub">
      {/* HERO BANNER */}
      <div className="ai-hero-banner">
        <div className="ai-hero-copy">
          <div className="section-kicker">SKILLSWAP INTELLIGENCE</div>
          <h2>AI Learning Coach &amp; Smart Matching</h2>
          <p>
            Discover high-fit peer swaps, personalized skill recommendations,
            custom week-by-week learning roadmaps, and conflict-free session
            slots tailored to your profile.
          </p>
        </div>

        <div className="ai-engine-pill" title="Active AI backend engine">
          <span className="ai-engine-dot" />
          <Wand2 size={15} />
          <span>{providerLabel}</span>
        </div>
      </div>

      {/* SUB-NAVIGATION */}
      <nav className="ai-subnav" aria-label="AI features">
        {AI_SUBTABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`ai-subnav-btn ${section === tab.id ? "active" : ""}`}
              onClick={() => setSection(tab.id)}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* =========================================
          1. SMART SKILL MATCHING
      ========================================= */}
      {section === "matches" && (
        <section className="ai-hub">
          <div className="ai-section-head">
            <div>
              <h3>Smart Skill Matches</h3>
              <p>
                Ranked by skill synergy, semantic overlap, proficiency fit,
                weekly availability, and peer trust signals.
              </p>
            </div>

            <div className="dash-filter-chips" role="group" aria-label="Match type">
              <button
                type="button"
                className={matchFilter === "ALL" ? "active" : ""}
                onClick={() => setMatchFilter("ALL")}
              >
                All Smart Matches
              </button>
              <button
                type="button"
                className={matchFilter === "MUTUAL" ? "active" : ""}
                onClick={() => setMatchFilter("MUTUAL")}
              >
                Mutual Swaps Only
              </button>
            </div>
          </div>

          {matchesError && (
            <div className="login-alert" role="alert">
              <AlertCircle size={16} />
              <span>{matchesError}</span>
            </div>
          )}

          {matchesLoading ? (
            <div className="dash-card dash-loading-card">
              <Loader2 size={22} className="login-spinner" />
              <span>Analyzing skill compatibility and schedules...</span>
            </div>
          ) : matches.length === 0 ? (
            <div className="dash-card dash-empty-box">
              <h3>No smart matches yet</h3>
              <p>
                Add skills you want to learn or can teach in &ldquo;My Skills&rdquo; to
                unlock AI-ranked peer matching.
              </p>
              {onNavigateTab && (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => onNavigateTab("overview")}
                >
                  Add My Skills <ArrowRight size={15} />
                </button>
              )}
            </div>
          ) : (
            <div className="ai-grid-2">
              {matches.map((match) => {
                const peer = match.user;
                const isSent =
                  sentIds[peer.userId] ||
                  match.connectionStatus === "PENDING_SENT";
                const isConnected = match.connectionStatus === "CONNECTED";

                return (
                  <article className="ai-match-card" key={peer.userId}>
                    <div className="ai-match-top">
                      <div className="ai-match-identity">
                        <div className="dash-avatar dash-avatar-fallback">
                          {peer.profilePicture ? (
                            <img src={peer.profilePicture} alt={peer.name} />
                          ) : (
                            peer.name?.charAt(0)?.toUpperCase() || "S"
                          )}
                        </div>
                        <div>
                          <h4>{peer.name}</h4>
                          <small>
                            {[peer.college, peer.department]
                              .filter(Boolean)
                              .join(" · ") || "SkillSwap Peer"}
                          </small>
                        </div>
                      </div>

                      <span className="ai-score-badge">
                        <Sparkles size={13} />
                        {match.matchScore}% Match
                      </span>
                    </div>

                    <div className="ai-badge-row">
                      {match.matchType === "MUTUAL" && (
                        <span className="ai-pill mutual">Mutual Swap</span>
                      )}
                      {match.theyCanTeachMe.map((s) => (
                        <span className="ai-pill" key={`teach-${s.skillId}`}>
                          Teaches {s.skillName}
                          {s.verified && (
                            <ShieldCheck size={12} color="#2563eb" />
                          )}
                        </span>
                      ))}
                      {match.iCanTeachThem.map((s) => (
                        <span className="ai-pill" key={`learn-${s.skillId}`}>
                          Wants {s.skillName}
                        </span>
                      ))}
                      {match.averageRating !== null && (
                        <span className="ai-pill verified">
                          <Star size={12} /> {match.averageRating} (
                          {match.reviewCount})
                        </span>
                      )}
                    </div>

                    <ul className="ai-reasons-list">
                      {match.matchReasons.slice(0, 3).map((reason, i) => (
                        <li key={i}>
                          <CheckCircle2 size={14} />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="ai-breakdown-bars">
                      <div className="ai-breakdown-item">
                        <span>Synergy</span>
                        <strong>
                          {match.compatibilityBreakdown.skillSynergy}/50
                        </strong>
                      </div>
                      <div className="ai-breakdown-item">
                        <span>Level Fit</span>
                        <strong>
                          {match.compatibilityBreakdown.proficiencyFit}/18
                        </strong>
                      </div>
                      <div className="ai-breakdown-item">
                        <span>Schedule</span>
                        <strong>
                          {match.compatibilityBreakdown.scheduleOverlap}/14
                        </strong>
                      </div>
                      <div className="ai-breakdown-item">
                        <span>Trust</span>
                        <strong>
                          {match.compatibilityBreakdown.trustScore}/12
                        </strong>
                      </div>
                    </div>

                    <div className="ai-card-actions">
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() =>
                          onInspectPeer && onInspectPeer(peer.userId)
                        }
                      >
                        View Profile
                      </button>

                      <button
                        type="button"
                        className="primary-button"
                        disabled={
                          isConnected ||
                          isSent ||
                          connectingIds[peer.userId]
                        }
                        onClick={() => handleConnect(peer.userId)}
                      >
                        {connectingIds[peer.userId] ? (
                          <>
                            <Loader2 size={14} className="login-spinner" />
                            Sending...
                          </>
                        ) : isConnected ? (
                          <>
                            <CheckCircle2 size={14} />
                            Connected
                          </>
                        ) : isSent ? (
                          <>
                            <CheckCircle2 size={14} />
                            Request Sent
                          </>
                        ) : (
                          <>
                            <UserPlus size={14} />
                            Connect
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* =========================================
          2. PERSONALIZED RECOMMENDATIONS
      ========================================= */}
      {section === "recommendations" && (
        <section className="ai-hub">
          <div className="ai-section-head">
            <div>
              <h3>Personalized Recommendations</h3>
              <p>
                Skills, peers, study groups, and next steps curated from your
                activity and skill graph.
              </p>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={loadRecommendations}
              disabled={recsLoading}
            >
              <RefreshCw
                size={14}
                className={recsLoading ? "login-spinner" : ""}
              />
              Refresh
            </button>
          </div>

          {recsError && (
            <div className="login-alert" role="alert">
              <AlertCircle size={16} />
              <span>{recsError}</span>
            </div>
          )}

          {recsLoading ? (
            <div className="dash-card dash-loading-card">
              <Loader2 size={22} className="login-spinner" />
              <span>Building your personalized recommendations...</span>
            </div>
          ) : recommendations ? (
            <>
              {/* AI INSIGHT BANNER */}
              <div className="dash-card">
                <div className="section-kicker">AI COACH INSIGHT</div>
                <h3 style={{ margin: "6px 0" }}>
                  {recommendations.profileInsights.headline}
                </h3>
                <p style={{ color: "var(--muted)", fontSize: "13.5px" }}>
                  {recommendations.profileInsights.coachTip}
                </p>
              </div>

              {/* NEXT BEST ACTIONS */}
              {recommendations.nextBestActions?.length > 0 && (
                <div>
                  <h4 style={{ marginBottom: 10, fontSize: 15 }}>
                    Next Best Actions
                  </h4>
                  <div className="ai-grid-3">
                    {recommendations.nextBestActions.map((action) => (
                      <article className="ai-match-card" key={action.id}>
                        <div className="ai-match-top">
                          <span className="ai-score-badge">
                            <Rocket size={12} />
                            {action.priority}
                          </span>
                        </div>
                        <h4 style={{ fontSize: 14.5 }}>{action.title}</h4>
                        <p style={{ fontSize: 12.5, color: "var(--muted)" }}>
                          {action.description}
                        </p>
                        <div className="ai-card-actions">
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => {
                              if (action.targetTab === "ai-coach") {
                                setSection("roadmap");
                              } else if (onNavigateTab) {
                                onNavigateTab(action.targetTab);
                              }
                            }}
                          >
                            {action.ctaLabel} <ArrowRight size={14} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* RECOMMENDED SKILLS */}
              <div>
                <h4 style={{ marginBottom: 10, fontSize: 15 }}>
                  Recommended Skills to Learn Next
                </h4>
                {recommendations.recommendedSkills.length === 0 ? (
                  <div className="dash-card dash-empty-box">
                    <p>Add a skill to unlock skill-graph recommendations.</p>
                  </div>
                ) : (
                  <div className="ai-grid-2">
                    {recommendations.recommendedSkills.map((skill) => {
                      const isAdded = addedSkills[skill.name];
                      return (
                        <article className="ai-match-card" key={skill.name}>
                          <div className="ai-match-top">
                            <div>
                              <span className="ai-pill">{skill.category}</span>
                              <h4 style={{ marginTop: 8, fontSize: 16 }}>
                                {skill.name}
                              </h4>
                            </div>
                            <span className="ai-score-badge">
                              {skill.confidenceScore}% Fit
                            </span>
                          </div>
                          <p style={{ fontSize: 13, color: "var(--muted)" }}>
                            {skill.reason}
                          </p>
                          <div className="ai-badge-row">
                            <span className="ai-pill">
                              <Users size={12} /> {skill.availableMentorsCount}{" "}
                              mentor{skill.availableMentorsCount === 1 ? "" : "s"}
                            </span>
                            <span className="ai-pill">
                              <BookOpen size={12} /> {skill.learnersCount}{" "}
                              learner{skill.learnersCount === 1 ? "" : "s"}
                            </span>
                          </div>
                          <div className="ai-card-actions">
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => jumpToRoadmapForSkill(skill.name)}
                            >
                              <MapIcon size={14} />
                              Build Roadmap
                            </button>
                            <button
                              type="button"
                              className="primary-button"
                              disabled={
                                isAdded || addingSkillName === skill.name
                              }
                              onClick={() => handleAddRecommendedSkill(skill)}
                            >
                              {addingSkillName === skill.name ? (
                                "Adding..."
                              ) : isAdded ? (
                                <>
                                  <CheckCircle2 size={14} /> Added
                                </>
                              ) : (
                                <>
                                  <Target size={14} /> Add Goal
                                </>
                              )}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* RECOMMENDED GROUPS & ASSIGNMENTS */}
              <div className="ai-grid-2">
                <div className="dash-card">
                  <div className="section-kicker">STUDY CIRCLES</div>
                  <h4 style={{ margin: "6px 0 12px" }}>
                    Recommended Learning Groups
                  </h4>
                  {recommendations.recommendedGroups.length === 0 ? (
                    <p style={{ fontSize: 13, color: "var(--muted)" }}>
                      You&apos;ve explored all active learning groups!
                    </p>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                      }}
                    >
                      {recommendations.recommendedGroups.map((group) => (
                        <div className="ai-milestone-item" key={group.groupId}>
                          <div className="ai-milestone-item-head">
                            <strong>{group.name}</strong>
                            <span className="ai-score-badge">
                              {group.relevanceScore}%
                            </span>
                          </div>
                          <p>{group.reason}</p>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginTop: 4,
                            }}
                          >
                            <small style={{ color: "var(--muted)" }}>
                              {group.memberCount} members
                            </small>
                            <button
                              type="button"
                              className="secondary-button"
                              style={{ padding: "6px 12px", fontSize: 12 }}
                              disabled={
                                joinedGroupIds[group.groupId] ||
                                joiningGroupId === group.groupId
                              }
                              onClick={() => handleJoinGroup(group.groupId)}
                            >
                              {joinedGroupIds[group.groupId]
                                ? "Requested"
                                : joiningGroupId === group.groupId
                                  ? "Sending..."
                                  : "Join Group"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="dash-card">
                  <div className="section-kicker">HANDS-ON PRACTICE</div>
                  <h4 style={{ margin: "6px 0 12px" }}>
                    Recommended Assignments
                  </h4>
                  {recommendations.recommendedAssignments.length === 0 ? (
                    <p style={{ fontSize: 13, color: "var(--muted)" }}>
                      No pending community assignments matching your track right
                      now.
                    </p>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                      }}
                    >
                      {recommendations.recommendedAssignments.map((a) => (
                        <div className="ai-milestone-item" key={a.assignmentId}>
                          <div className="ai-milestone-item-head">
                            <strong>{a.title}</strong>
                            <span className="ai-pill">{a.skillName}</span>
                          </div>
                          <p>{a.reason}</p>
                          <div className="ai-milestone-meta">
                            <span>By {a.creatorName}</span>
                            {a.deadline && (
                              <span>
                                · Due{" "}
                                {new Date(a.deadline).toLocaleDateString(
                                  "en-IN"
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </section>
      )}

      {/* =========================================
          3. LEARNING ROADMAP GENERATOR
      ========================================= */}
      {section === "roadmap" && (
        <section className="ai-hub">
          <div className="ai-section-head">
            <div>
              <h3>AI Learning Roadmap Generator</h3>
              <p>
                Generate a customized phase-by-phase plan with deliverables,
                peer session topics, and saveable milestones.
              </p>
            </div>
          </div>

          {roadmapError && (
            <div className="login-alert" role="alert">
              <AlertCircle size={16} />
              <span>{roadmapError}</span>
            </div>
          )}

          {roadmapSavedMsg && (
            <div className="ai-peer-tip" role="status">
              <CheckCircle2 size={16} color="#16a34a" />
              <span>{roadmapSavedMsg}</span>
            </div>
          )}

          <div className="ai-roadmap-layout">
            {/* GENERATOR FORM */}
            <form
              className="dash-card ai-roadmap-form"
              onSubmit={(e) => handleGenerateRoadmap(e)}
            >
              <div className="section-kicker">CUSTOMIZE PATH</div>
              <h4 style={{ fontSize: 16, marginBottom: 4 }}>
                What do you want to master?
              </h4>

              <div className="ai-quick-skills">
                {Array.from(
                  new Set([
                    ...learnSkills.map((s) => s.skill?.name).filter(Boolean),
                    ...SUGGESTED_ROADMAP_SKILLS,
                  ])
                )
                  .slice(0, 8)
                  .map((skillLabel) => (
                    <button
                      type="button"
                      key={skillLabel}
                      className="ai-quick-skill-chip"
                      onClick={() =>
                        setRoadmapForm((prev) => ({
                          ...prev,
                          skillName: skillLabel,
                        }))
                      }
                    >
                      {skillLabel}
                    </button>
                  ))}
              </div>

              <label>
                Target Skill
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={roadmapForm.skillName}
                  onChange={(e) =>
                    setRoadmapForm({ ...roadmapForm, skillName: e.target.value })
                  }
                  placeholder="e.g. React, Python, System Design"
                />
              </label>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label>
                  Current Level
                  <select
                    value={roadmapForm.currentLevel}
                    onChange={(e) =>
                      setRoadmapForm({
                        ...roadmapForm,
                        currentLevel: e.target.value,
                      })
                    }
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </label>

                <label>
                  Target Level
                  <select
                    value={roadmapForm.targetLevel}
                    onChange={(e) =>
                      setRoadmapForm({
                        ...roadmapForm,
                        targetLevel: e.target.value,
                      })
                    }
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label>
                  Hours / Week
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={roadmapForm.weeklyHours}
                    onChange={(e) =>
                      setRoadmapForm({
                        ...roadmapForm,
                        weeklyHours: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Target Weeks
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={roadmapForm.targetWeeks}
                    onChange={(e) =>
                      setRoadmapForm({
                        ...roadmapForm,
                        targetWeeks: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label>
                Learning Goal (optional)
                <textarea
                  rows={2}
                  maxLength={300}
                  value={roadmapForm.goal}
                  onChange={(e) =>
                    setRoadmapForm({ ...roadmapForm, goal: e.target.value })
                  }
                  placeholder="e.g. Build a full-stack portfolio project"
                />
              </label>

              <button
                type="submit"
                className="primary-button"
                disabled={generatingRoadmap}
                style={{ width: "100%", justifyContent: "center" }}
              >
                {generatingRoadmap ? (
                  <>
                    <Loader2 size={16} className="login-spinner" />
                    Generating Roadmap...
                  </>
                ) : (
                  <>
                    <Wand2 size={16} />
                    Generate AI Roadmap
                  </>
                )}
              </button>
            </form>

            {/* GENERATED ROADMAP OUTPUT */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {generatedRoadmap ? (
                <div className="dash-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div className="ai-section-head">
                    <div>
                      <span className="section-kicker">
                        GENERATED ROADMAP · {generatedRoadmap.estimatedWeeks} WEEKS ·{" "}
                        {generatedRoadmap.totalHours} HRS
                      </span>
                      <h3>{generatedRoadmap.skillName} Mastery Path</h3>
                      <p>{generatedRoadmap.summary}</p>
                    </div>

                    <button
                      type="button"
                      className="primary-button"
                      onClick={handleSaveRoadmap}
                      disabled={savingRoadmap}
                    >
                      {savingRoadmap ? (
                        <>
                          <Loader2 size={15} className="login-spinner" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Award size={15} />
                          Save to Tracker
                        </>
                      )}
                    </button>
                  </div>

                  {generatedRoadmap.missingPrerequisites?.length > 0 && (
                    <div className="ai-peer-tip">
                      <Layers size={15} />
                      <span>
                        Suggested prerequisites to brush up on:{" "}
                        <strong>
                          {generatedRoadmap.missingPrerequisites.join(", ")}
                        </strong>
                      </span>
                    </div>
                  )}

                  {generatedRoadmap.phases.map((phase) => (
                    <div className="ai-phase-card" key={phase.phaseNumber}>
                      <div className="ai-phase-header">
                        <div>
                          <span className="ai-phase-num">
                            Phase {phase.phaseNumber} · {phase.durationWeeks}{" "}
                            week{phase.durationWeeks === 1 ? "" : "s"}
                          </span>
                          <h4>{phase.title}</h4>
                          <p className="ai-phase-focus">{phase.focus}</p>
                        </div>
                      </div>

                      <div className="ai-milestone-list">
                        {phase.milestones.map((m, idx) => (
                          <div className="ai-milestone-item" key={idx}>
                            <div className="ai-milestone-item-head">
                              <strong>{m.title}</strong>
                              <span className="ai-pill">
                                <Clock3 size={11} /> ~{m.estimatedHours}h
                              </span>
                            </div>
                            <p>{m.description}</p>
                            <div className="ai-milestone-meta">
                              <span>
                                <strong>Deliverable:</strong> {m.deliverable}
                              </span>
                              <span>
                                · <strong>Swap Topic:</strong> {m.sessionTopic}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="ai-peer-tip">
                        <Users size={15} />
                        <span>{phase.peerSwapTip}</span>
                      </div>
                    </div>
                  ))}

                  {generatedRoadmap.matchingMentors?.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: 14, marginBottom: 8 }}>
                        SkillSwap Mentors for {generatedRoadmap.skillName}
                      </h4>
                      <div className="ai-grid-2">
                        {generatedRoadmap.matchingMentors.map((mentor) => (
                          <div
                            className="ai-milestone-item"
                            key={mentor.userId}
                          >
                            <div className="ai-milestone-item-head">
                              <strong>{mentor.name}</strong>
                              {mentor.verified && (
                                <span className="ai-pill verified">
                                  Verified
                                </span>
                              )}
                            </div>
                            <p>
                              Teaches {mentor.skillName}
                              {mentor.proficiency
                                ? ` (${mentor.proficiency.toLowerCase()})`
                                : ""}
                            </p>
                            <div>
                              <button
                                type="button"
                                className="secondary-button"
                                style={{ padding: "5px 10px", fontSize: 12 }}
                                onClick={() =>
                                  onInspectPeer && onInspectPeer(mentor.userId)
                                }
                              >
                                View Mentor
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="dash-card dash-empty-box">
                  <MapIcon size={30} />
                  <h4>Generate a personalized roadmap</h4>
                  <p>
                    Choose any skill on the left and click &ldquo;Generate AI Roadmap&rdquo;
                    to create a milestone plan tailored to your level.
                  </p>
                </div>
              )}

              {/* SAVED ROADMAPS PROGRESS TRACKER */}
              <div className="dash-card">
                <div className="section-kicker">MY ACTIVE TRACKER</div>
                <h4 style={{ margin: "6px 0 12px" }}>
                  Saved Roadmaps &amp; Milestones
                </h4>

                {progressLoading ? (
                  <p style={{ fontSize: 13, color: "var(--muted)" }}>
                    Loading saved roadmaps...
                  </p>
                ) : savedProgressList.length === 0 ? (
                  <p style={{ fontSize: 13, color: "var(--muted)" }}>
                    No saved roadmaps yet. Generate one above and click
                    &ldquo;Save to Tracker&rdquo; to track milestones here.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 14,
                    }}
                  >
                    {savedProgressList.map((progress) => (
                      <div
                        className="ai-progress-card"
                        key={progress.progressId}
                      >
                        <div className="ai-match-top">
                          <div>
                            <h4>{progress.skill?.name}</h4>
                            <small style={{ color: "var(--muted)" }}>
                              {progress.learningGoal}
                            </small>
                          </div>
                          <span className="ai-score-badge">
                            {progress.progressPercentage}% Complete
                          </span>
                        </div>

                        <div className="ai-progress-bar-track">
                          <div
                            className="ai-progress-bar-fill"
                            style={{
                              width: `${progress.progressPercentage}%`,
                            }}
                          />
                        </div>

                        {progress.milestones?.length > 0 && (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: 8,
                            }}
                          >
                            {progress.milestones.map((m) => {
                              const done = m.status === "COMPLETED";
                              return (
                                <button
                                  type="button"
                                  key={m.milestoneId}
                                  className={`ai-tracker-milestone-btn ${
                                    done ? "completed" : ""
                                  }`}
                                  disabled={
                                    togglingMilestoneId === m.milestoneId
                                  }
                                  onClick={() =>
                                    handleToggleMilestone(m.milestoneId)
                                  }
                                >
                                  {togglingMilestoneId === m.milestoneId ? (
                                    <Loader2
                                      size={16}
                                      className="login-spinner"
                                    />
                                  ) : done ? (
                                    <CheckCircle2 size={16} color="#16a34a" />
                                  ) : (
                                    <Circle size={16} color="var(--muted)" />
                                  )}
                                  <div>
                                    <strong style={{ fontSize: 13 }}>
                                      {m.title}
                                    </strong>
                                    {m.description && (
                                      <p
                                        style={{
                                          fontSize: 12,
                                          color: "var(--muted)",
                                          marginTop: 2,
                                        }}
                                      >
                                        {m.description}
                                      </p>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =========================================
          4. SMART SESSION RECOMMENDATIONS
      ========================================= */}
      {section === "sessions" && (
        <section className="ai-hub">
          <div className="ai-section-head">
            <div>
              <h3>Smart Session Recommendations</h3>
              <p>
                Conflict-free session times paired with your active learning
                milestones and accepted peers.
              </p>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={loadSessionRecs}
              disabled={sessionRecsLoading}
            >
              <RefreshCw
                size={14}
                className={sessionRecsLoading ? "login-spinner" : ""}
              />
              Refresh Slots
            </button>
          </div>

          {sessionRecsError && (
            <div className="login-alert" role="alert">
              <AlertCircle size={16} />
              <span>{sessionRecsError}</span>
            </div>
          )}

          {sessionRecsLoading ? (
            <div className="dash-card dash-loading-card">
              <Loader2 size={22} className="login-spinner" />
              <span>
                Checking mutual availability &amp; conflict-free windows...
              </span>
            </div>
          ) : sessionRecs ? (
            <>
              <div className="ai-peer-tip">
                <CalendarClock size={16} />
                <span>{sessionRecs.summary}</span>
              </div>

              {sessionRecs.recommendations.length === 0 ? (
                <div className="dash-card dash-empty-box">
                  <h4>No session recommendations yet</h4>
                  <p>
                    Connect with peers and add weekly availability slots to get
                    smart session times.
                  </p>
                </div>
              ) : (
                <div className="ai-grid-2">
                  {sessionRecs.recommendations.map((rec) => (
                    <article className="ai-match-card" key={rec.id}>
                      <div className="ai-match-top">
                        <div>
                          <span className="ai-pill mutual">
                            {rec.focusSkill}
                          </span>
                          <h4 style={{ marginTop: 8 }}>{rec.title}</h4>
                        </div>
                        <span className="ai-score-badge">
                          {rec.fitScore}% Fit
                        </span>
                      </div>

                      <p style={{ fontSize: 13, color: "var(--muted)" }}>
                        {rec.description}
                      </p>

                      <div className="ai-badge-row">
                        <span className="ai-pill">
                          <Users size={12} /> With {rec.partner.name}
                        </span>
                        <span className="ai-pill">
                          {rec.suggestedMode === "ONLINE"
                            ? "Online"
                            : "In-person"}
                        </span>
                        {rec.recommendedSlot && (
                          <span className="ai-pill verified">
                            <CalendarCheck size={12} />{" "}
                            {formatSlotDateTime(
                              rec.recommendedSlot.scheduledAt
                            )}{" "}
                            ({rec.recommendedSlot.durationMinutes}m)
                          </span>
                        )}
                      </div>

                      <ul className="ai-reasons-list">
                        {rec.reasons.map((reason, idx) => (
                          <li key={idx}>
                            <CheckCircle2 size={14} />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="ai-card-actions">
                        {rec.requiresConnection ? (
                          <button
                            type="button"
                            className="primary-button"
                            disabled={
                              sentIds[rec.partner.userId] ||
                              connectingIds[rec.partner.userId]
                            }
                            onClick={() => handleConnect(rec.partner.userId)}
                          >
                            {sentIds[rec.partner.userId]
                              ? "Connection Sent"
                              : "Connect First"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="primary-button"
                            onClick={() =>
                              onQuickScheduleSession &&
                              onQuickScheduleSession(rec)
                            }
                          >
                            <CalendarCheck size={14} />
                            One-Click Schedule
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </section>
      )}
    </div>
  );
}
