
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle, ArrowRight, Award, BookOpen, CalendarCheck,
  CalendarClock, CheckCircle2, Circle, Clock3, Compass,
  Layers, Loader2, Map as MapIcon, RefreshCw, Rocket,
  ShieldCheck, Sparkles, Star, Target, UserPlus, Users, Wand2,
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

const SUBTABS = [
  { id: "matches", label: "Smart Matches", icon: Sparkles },
  { id: "recommendations", label: "For You", icon: Compass },
  { id: "roadmap", label: "Learning Roadmap", icon: MapIcon },
  { id: "sessions", label: "Smart Sessions", icon: CalendarClock },
];

const SUGGESTED_SKILLS = [
  "React", "Node.js", "Python", "Machine Learning",
  "UI/UX Design", "JavaScript", "TypeScript", "Public Speaking",
];

const errorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

function DonutChart({ title, segments, centerLabel }) {
  const total = segments.reduce((sum, item) => sum + item.value, 0);
  let offset = 0;

  const gradient = segments.map((item) => {
    const start = offset;
    const percent = total ? (item.value / total) * 100 : 0;
    offset += percent;
    return `${item.color} ${start}% ${offset}%`;
  }).join(", ");

  return (
    <article className="ai-chart-card">
      <h4>{title}</h4>
      <div className="ai-donut-layout">
        <div
          className="ai-donut-chart"
          style={{
            background: total ? `conic-gradient(${gradient})` : "#e9e3dc",
          }}
        >
          <div className="ai-donut-hole">
            <strong>{total}</strong>
            <span>{centerLabel}</span>
          </div>
        </div>
        <div className="ai-donut-legend">
          {segments.map((item) => (
            <div className="ai-donut-legend-item" key={item.label}>
              <span className="ai-donut-dot" style={{ background: item.color }} />
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

function BarChart({ title, items, emptyLabel = "No data available yet" }) {
  return (
    <article className="ai-chart-card">
      <h4>{title}</h4>
      {items.length ? (
        <div className="ai-dynamic-chart">
          {items.map((item, index) => {
            const value = Math.min(100, Math.max(0, Number(item.value) || 0));
            return (
              <div className="ai-dynamic-bar-row" key={`${item.label}-${index}`}>
                <div className="ai-dynamic-bar-info">
                  <span title={item.label}>{item.label}</span>
                  <strong>{value}%</strong>
                </div>
                <div className="ai-dynamic-bar-track">
                  <div
                    className="ai-dynamic-bar-fill"
                    style={{ width: `${value}%`, animationDelay: `${index * 80}ms` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="ai-chart-empty">
          <Layers size={24} />
          <span>{emptyLabel}</span>
        </div>
      )}
    </article>
  );
}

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
    (next) => onSectionChange?.(next),
    [onSectionChange]
  );

  const learnSkills = useMemo(
    () => skills.filter((skill) => skill.skillType === "LEARN"),
    [skills]
  );

  const [aiStatus, setAiStatus] = useState(null);

  const [matchFilter, setMatchFilter] = useState("ALL");
  const [matches, setMatches] = useState([]);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [matchesError, setMatchesError] = useState("");
  const [connectingIds, setConnectingIds] = useState({});
  const [sentIds, setSentIds] = useState({});

  const [recommendations, setRecommendations] = useState(null);
  const [recsLoading, setRecsLoading] = useState(true);
  const [recsError, setRecsError] = useState("");
  const [addingSkillName, setAddingSkillName] = useState("");
  const [addedSkills, setAddedSkills] = useState({});
  const [joiningGroupId, setJoiningGroupId] = useState("");
  const [joinedGroupIds, setJoinedGroupIds] = useState({});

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

  const [sessionRecs, setSessionRecs] = useState(null);
  const [sessionRecsLoading, setSessionRecsLoading] = useState(true);
  const [sessionRecsError, setSessionRecsError] = useState("");

  const sessionItems = sessionRecs?.recommendations || [];

  const providerLabel =
    aiStatus?.provider === "gemini"
      ? "Gemini AI Active"
      : aiStatus?.provider === "openai"
        ? "OpenAI Active"
        : "Smart Local AI Engine";

  const roadmapAverage = savedProgressList.length
    ? Math.round(
        savedProgressList.reduce(
          (sum, item) => sum + Math.min(100, Math.max(0, Number(item.progressPercentage) || 0)),
          0
        ) / savedProgressList.length
      )
    : 0;

  const completedRoadmaps = savedProgressList.filter(
    (item) => Number(item.progressPercentage) >= 100
  ).length;

  const activeRoadmaps = savedProgressList.length - completedRoadmaps;

  const loadSmartMatches = useCallback(async (typeFilter = matchFilter) => {
    setMatchesLoading(true);
    setMatchesError("");
    try {
      const response = await getSmartMatches({ type: typeFilter });
      setMatches(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      setMatchesError(errorMessage(err, "Failed to load smart matches."));
    } finally {
      setMatchesLoading(false);
    }
  }, [matchFilter]);

  const loadRecommendations = useCallback(async () => {
    setRecsLoading(true);
    setRecsError("");
    try {
      setRecommendations(await getPersonalizedRecommendations());
    } catch (err) {
      setRecsError(errorMessage(err, "Failed to load recommendations."));
    } finally {
      setRecsLoading(false);
    }
  }, []);

  const loadSavedProgress = useCallback(async () => {
    setProgressLoading(true);
    try {
      const data = await getMyLearningProgress();
      setSavedProgressList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Unable to load learning progress:", err);
      setSavedProgressList([]);
    } finally {
      setProgressLoading(false);
    }
  }, []);

  const loadSessionRecs = useCallback(async () => {
    setSessionRecsLoading(true);
    setSessionRecsError("");
    try {
      setSessionRecs(await getSmartSessionRecommendations());
    } catch (err) {
      setSessionRecsError(errorMessage(err, "Failed to load session recommendations."));
    } finally {
      setSessionRecsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      getAIStatus().then((data) => {
        if (active) setAiStatus(data);
      }).catch(() => {
        if (active) setAiStatus({ configured: false, provider: "local-engine" });
      }),
      getPersonalizedRecommendations().then((data) => {
        if (active) setRecommendations(data);
      }).catch((err) => {
        if (active) setRecsError(errorMessage(err, "Failed to load recommendations."));
      }).finally(() => {
        if (active) setRecsLoading(false);
      }),
      getMyLearningProgress().then((data) => {
        if (active) setSavedProgressList(Array.isArray(data) ? data : []);
      }).catch(() => {
        if (active) setSavedProgressList([]);
      }).finally(() => {
        if (active) setProgressLoading(false);
      }),
      getSmartSessionRecommendations().then((data) => {
        if (active) setSessionRecs(data);
      }).catch((err) => {
        if (active) setSessionRecsError(errorMessage(err, "Failed to load session recommendations."));
      }).finally(() => {
        if (active) setSessionRecsLoading(false);
      }),
    ]);

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setMatchesLoading(true);
    setMatchesError("");

    getSmartMatches({ type: matchFilter })
      .then((response) => {
        if (active) setMatches(Array.isArray(response?.data) ? response.data : []);
      })
      .catch((err) => {
        if (active) setMatchesError(errorMessage(err, "Failed to load smart matches."));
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
      await Promise.resolve(onConnectionsChanged?.());
      setMatches((prev) =>
        prev.map((match) =>
          match.user?.userId === receiverId
            ? { ...match, connectionStatus: "PENDING_SENT" }
            : match
        )
      );
    } catch (err) {
      setMatchesError(errorMessage(err, "Unable to send connection request."));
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
      await loadSmartMatches(matchFilter);
    } catch (err) {
      setRecsError(errorMessage(err, `Could not add ${skill.name}.`));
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
      setRecsError(errorMessage(err, "Could not send group join request."));
    } finally {
      setJoiningGroupId("");
    }
  };

  const handleGenerateRoadmap = async (event, overrideSkill, overrideGoal) => {
    event?.preventDefault();
    const skillName = (overrideSkill || roadmapForm.skillName).trim();

    if (skillName.length < 2) {
      setRoadmapError("Please enter a skill name with at least 2 characters.");
      return;
    }

    const goal = (overrideGoal ?? roadmapForm.goal).trim();
    setRoadmapError("");
    setRoadmapSavedMsg("");
    setGeneratedRoadmap(null);
    setGeneratingRoadmap(true);

    try {
      const data = await generateLearningRoadmap({
        skillName,
        currentLevel: roadmapForm.currentLevel,
        targetLevel: roadmapForm.targetLevel,
        weeklyHours: Number(roadmapForm.weeklyHours) || 5,
        targetWeeks: Number(roadmapForm.targetWeeks) || 6,
        goal: goal || undefined,
      });
      setGeneratedRoadmap(data);
    } catch (err) {
      setRoadmapError(errorMessage(err, "Failed to generate roadmap."));
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  const handleSaveRoadmap = async () => {
    if (!generatedRoadmap || savingRoadmap) return;

    const existing = savedProgressList.find(
      (item) => item.skill?.name?.trim().toLowerCase() ===
        generatedRoadmap.skillName?.trim().toLowerCase()
    );

    if (existing && !window.confirm(
      `A roadmap for ${generatedRoadmap.skillName} already exists. Replace it and reset its progress?`
    )) return;

    const milestones = (generatedRoadmap.phases || []).flatMap((phase) =>
      (phase.milestones || []).map((milestone) => ({
        title: `Phase ${phase.phaseNumber}: ${milestone.title}`.slice(0, 150),
        description: `${milestone.description || ""} Deliverable: ${milestone.deliverable || "Practice project"}`.slice(0, 500),
      }))
    );

    if (milestones.length < 1 || milestones.length > 20) {
      setRoadmapError("A saved roadmap must contain between 1 and 20 milestones.");
      return;
    }

    setSavingRoadmap(true);
    setRoadmapError("");
    setRoadmapSavedMsg("");

    try {
      await saveLearningRoadmap({
        skillName: generatedRoadmap.skillName,
        learningGoal: generatedRoadmap.goal || `Learn ${generatedRoadmap.skillName}`,
        currentLevel: generatedRoadmap.currentLevel,
        targetLevel: generatedRoadmap.targetLevel,
        estimatedWeeks: generatedRoadmap.estimatedWeeks,
        milestones,
      });
      setRoadmapSavedMsg(`Your ${generatedRoadmap.skillName} roadmap was saved successfully.`);
      await loadSavedProgress();
    } catch (err) {
      setRoadmapError(errorMessage(err, "Failed to save roadmap."));
    } finally {
      setSavingRoadmap(false);
    }
  };

  const handleToggleMilestone = async (milestoneId) => {
    if (togglingMilestoneId) return;
    setTogglingMilestoneId(milestoneId);
    setRoadmapError("");
    try {
      const updated = await toggleRoadmapMilestone(milestoneId);
      setSavedProgressList((prev) =>
        prev.map((item) => item.progressId === updated.progressId ? updated : item)
      );
    } catch (err) {
      setRoadmapError(errorMessage(err, "Could not update milestone."));
    } finally {
      setTogglingMilestoneId("");
    }
  };

  const jumpToRoadmapForSkill = (skillName) => {
    const goal = `Master ${skillName} through structured milestones and peer swaps`;
    setRoadmapForm((prev) => ({ ...prev, skillName, goal }));
    setGeneratedRoadmap(null);
    setRoadmapError("");
    setRoadmapSavedMsg("");
    setSection("roadmap");
    handleGenerateRoadmap(null, skillName, goal);
  };

  const analytics = useMemo(() => {
    if (section === "matches") {
      return matches.slice(0, 5).map((match, index) => ({
        label: match.user?.name || `Peer ${index + 1}`,
        value: Number(match.matchScore) || 0,
      }));
    }

    if (section === "recommendations") {
      return (recommendations?.recommendedSkills || []).slice(0, 5).map((skill) => ({
        label: skill.name,
        value: Number(skill.confidenceScore) || 0,
      }));
    }

    if (section === "roadmap") {
      return savedProgressList.slice(0, 5).map((item) => ({
        label: item.skill?.name || "Learning path",
        value: Number(item.progressPercentage) || 0,
      }));
    }

    return sessionItems.slice(0, 5).map((item) => ({
      label: item.focusSkill || item.title || "Session",
      value: Number(item.fitScore) || 0,
    }));
  }, [section, matches, recommendations, savedProgressList, sessionItems]);

  const sessionReady = sessionItems.filter((item) => item.canScheduleNow).length;
  const sessionNeedsConnection = sessionItems.filter(
    (item) => !item.canScheduleNow && item.requiresConnection
  ).length;
  const sessionOther = Math.max(0, sessionItems.length - sessionReady - sessionNeedsConnection);
  const sessionHigh = sessionItems.filter((item) => Number(item.fitScore) >= 80).length;
  const sessionMedium = sessionItems.filter(
    (item) => Number(item.fitScore) >= 60 && Number(item.fitScore) < 80
  ).length;
  const sessionLow = sessionItems.filter((item) => Number(item.fitScore) < 60).length;

  return (
    <div className="ai-coach-page">
      <header className="ai-coach-header">
        <div>
          <div className="ai-eyebrow"><Sparkles size={14} /> YOUR PERSONAL LEARNING ASSISTANT</div>
          <h2>AI Coach <span>Hub</span></h2>
          <p>Discover peers, build learning paths, and turn your goals into progress.</p>
        </div>
        <div className="ai-provider-status">
          <span className="ai-status-indicator" />
          <div>
            <strong>{providerLabel}</strong>
            <small>{aiStatus?.configured === false ? "Fallback mode" : "Ready to assist"}</small>
          </div>
        </div>
      </header>

      <nav className="ai-subtabs" aria-label="AI Coach sections">
        {SUBTABS.map(({ id, label, icon: Icon }) => (
          <button
            type="button"
            key={id}
            className={section === id ? "active" : ""}
            onClick={() => setSection(id)}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </nav>

      <section className="ai-analytics-grid">
        {section === "roadmap" && (
          <div className="ai-mini-stat">
            <span>Average progress</span>
            <strong>{roadmapAverage}%</strong>
          </div>
        )}
        {section === "roadmap" && (
          <div className="ai-mini-stat">
            <span>Active roadmaps</span>
            <strong>{activeRoadmaps}</strong>
          </div>
        )}
        {section === "roadmap" && (
          <div className="ai-mini-stat">
            <span>Completed</span>
            <strong>{completedRoadmaps}</strong>
          </div>
        )}

        {section === "sessions" ? (
          <>
            <DonutChart
              title="Session Availability"
              centerLabel="Sessions"
              segments={[
                { label: "Ready to schedule", value: sessionReady, color: "#F47721" },
                { label: "Needs connection", value: sessionNeedsConnection, color: "#FFC247" },
                { label: "Other suggestions", value: sessionOther, color: "#A9A29B" },
              ]}
            />
            <DonutChart
              title="Compatibility Levels"
              centerLabel="Matches"
              segments={[
                { label: "High fit", value: sessionHigh, color: "#F47721" },
                { label: "Medium fit", value: sessionMedium, color: "#FFC247" },
                { label: "Low fit", value: sessionLow, color: "#A9A29B" },
              ]}
            />
          </>
        ) : (
          <BarChart
            title={
              section === "matches" ? "Peer Compatibility" :
              section === "recommendations" ? "Recommendation Confidence" :
              "Roadmap Progress"
            }
            items={analytics}
          />
        )}
      </section>

      {section === "matches" && (
        <section className="ai-hub">
          <div className="ai-section-head">
            <div>
              <span className="ai-eyebrow">PEER DISCOVERY</span>
              <h3>Smart Skill Matches</h3>
              <p>Find people whose skills, goals, and availability complement yours.</p>
            </div>
            <div className="dash-filter-chips">
              <button className={matchFilter === "ALL" ? "active" : ""} onClick={() => setMatchFilter("ALL")}>All Matches</button>
              <button className={matchFilter === "MUTUAL" ? "active" : ""} onClick={() => setMatchFilter("MUTUAL")}>Mutual Swaps</button>
            </div>
          </div>

          {matchesError && <div className="login-alert"><AlertCircle size={16} />{matchesError}</div>}

          {matchesLoading ? (
            <div className="ai-loading"><Loader2 className="login-spinner" /> Analyzing skill compatibility...</div>
          ) : matches.length === 0 ? (
            <div className="ai-empty-state">
              <Users size={30} />
              <h3>No smart matches yet</h3>
              <p>Add skills you want to learn or can teach to unlock peer matching.</p>
              {onNavigateTab && <button className="primary-button" onClick={() => onNavigateTab("overview")}>Add My Skills <ArrowRight size={15} /></button>}
            </div>
          ) : (
            <div className="ai-grid-2">
              {matches.map((match) => {
                const peer = match.user;
                if (!peer?.userId) return null;
                const isSent = sentIds[peer.userId] || match.connectionStatus === "PENDING_SENT";
                const isConnected = match.connectionStatus === "CONNECTED";

                return (
                  <article className="ai-match-card" key={peer.userId}>
                    <div className="ai-match-top">
                      <div className="ai-match-identity">
                        <div className="ai-avatar">
                          {peer.profilePicture ? <img src={peer.profilePicture} alt={peer.name} /> : peer.name?.charAt(0)?.toUpperCase() || "S"}
                        </div>
                        <div>
                          <h4>{peer.name}</h4>
                          <small>{[peer.college, peer.department].filter(Boolean).join(" · ") || "SkillSwap Peer"}</small>
                        </div>
                      </div>
                      <span className="ai-score-badge"><Sparkles size={13} /> {match.matchScore}% Match</span>
                    </div>

                    <div className="ai-badge-row">
                      {match.matchType === "MUTUAL" && <span className="ai-pill mutual">Mutual Swap</span>}
                      {(match.theyCanTeachMe || []).map((skill) => (
                        <span className="ai-pill" key={`teach-${skill.skillId}`}>
                          Teaches {skill.skillName}
                          {skill.verified && <ShieldCheck size={12} />}
                        </span>
                      ))}
                      {(match.iCanTeachThem || []).map((skill) => (
                        <span className="ai-pill" key={`learn-${skill.skillId}`}>Wants {skill.skillName}</span>
                      ))}
                      {match.averageRating != null && <span className="ai-pill verified"><Star size={12} /> {match.averageRating} ({match.reviewCount})</span>}
                    </div>

                    {(match.matchReasons || []).length > 0 && (
                      <ul className="ai-reasons-list">
                        {match.matchReasons.slice(0, 3).map((reason, index) => (
                          <li key={index}><CheckCircle2 size={14} />{reason}</li>
                        ))}
                      </ul>
                    )}

                    <div className="ai-breakdown-bars">
                      {[
                        ["Skill synergy", match.compatibilityBreakdown?.skillSynergy, 50],
                        ["Level fit", match.compatibilityBreakdown?.proficiencyFit, 18],
                        ["Schedule", match.compatibilityBreakdown?.scheduleOverlap, 14],
                        ["Trust", match.compatibilityBreakdown?.trustScore, 12],
                      ].map(([label, value, max]) => (
                        <div className="ai-breakdown-item" key={label}>
                          <span>{label}</span><strong>{value ?? 0}/{max}</strong>
                        </div>
                      ))}
                    </div>

                    <div className="ai-card-actions">
                      <button className="secondary-button" onClick={() => onInspectPeer?.(peer.userId)}>View Profile</button>
                      <button
                        className="primary-button"
                        disabled={isConnected || isSent || connectingIds[peer.userId]}
                        onClick={() => handleConnect(peer.userId)}
                      >
                        {connectingIds[peer.userId] ? "Sending..." : isConnected ? "Connected" : isSent ? "Request Sent" : <><UserPlus size={14} /> Connect</>}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {section === "recommendations" && (
        <section className="ai-hub">
          <div className="ai-section-head">
            <div>
              <span className="ai-eyebrow">CURATED FOR YOUR GROWTH</span>
              <h3>Personalized Recommendations</h3>
              <p>Explore skills, study groups, mentors, and practical next steps.</p>
            </div>
            <button className="secondary-button" onClick={loadRecommendations} disabled={recsLoading}>
              <RefreshCw size={14} className={recsLoading ? "login-spinner" : ""} /> Refresh
            </button>
          </div>

          {recsError && <div className="login-alert"><AlertCircle size={16} />{recsError}</div>}
          {recsLoading ? <div className="ai-loading"><Loader2 className="login-spinner" /> Preparing your recommendations...</div> : recommendations ? (
            <>
              <div className="ai-insight-card">
                <span className="ai-eyebrow">AI COACH INSIGHT</span>
                <h3>{recommendations.profileInsights?.headline || "Your learning journey starts here"}</h3>
                <p>{recommendations.profileInsights?.coachTip || "Explore recommended skills and learning opportunities."}</p>
              </div>

              {(recommendations.nextBestActions || []).length > 0 && (
                <div>
                  <h4 className="ai-subsection-title">Your Next Best Actions</h4>
                  <div className="ai-grid-3">
                    {recommendations.nextBestActions.map((action) => (
                      <article className="ai-match-card" key={action.id}>
                        <span className="ai-score-badge"><Rocket size={12} /> {action.priority}</span>
                        <h4>{action.title}</h4>
                        <p>{action.description}</p>
                        <button className="secondary-button" onClick={() => action.targetTab === "ai-coach" ? setSection("roadmap") : onNavigateTab?.(action.targetTab)}>
                          {action.ctaLabel} <ArrowRight size={14} />
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="ai-subsection-title">Recommended Skills to Learn</h4>
                {(recommendations.recommendedSkills || []).length === 0 ? (
                  <div className="ai-empty-state"><p>Add a skill to unlock skill-graph recommendations.</p></div>
                ) : (
                  <div className="ai-grid-2">
                    {recommendations.recommendedSkills.map((skill) => (
                      <article className="ai-match-card" key={skill.name}>
                        <div className="ai-match-top">
                          <div><span className="ai-pill">{skill.category}</span><h4>{skill.name}</h4></div>
                          <span className="ai-score-badge">{skill.confidenceScore}% Fit</span>
                        </div>
                        <p>{skill.reason}</p>
                        <div className="ai-badge-row">
                          <span className="ai-pill"><Users size={12} /> {skill.availableMentorsCount} mentors</span>
                          <span className="ai-pill"><BookOpen size={12} /> {skill.learnersCount} learners</span>
                        </div>
                        <div className="ai-card-actions">
                          <button className="secondary-button" onClick={() => jumpToRoadmapForSkill(skill.name)}><MapIcon size={14} /> Build Roadmap</button>
                          <button className="primary-button" disabled={addedSkills[skill.name] || addingSkillName === skill.name} onClick={() => handleAddRecommendedSkill(skill)}>
                            {addingSkillName === skill.name ? "Adding..." : addedSkills[skill.name] ? "Added" : <><Target size={14} /> Add Goal</>}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <div className="ai-grid-2">
                <article className="ai-panel-card">
                  <span className="ai-eyebrow">STUDY CIRCLES</span>
                  <h4>Recommended Learning Groups</h4>
                  {(recommendations.recommendedGroups || []).length ? (
                    <div className="ai-stack">
                      {recommendations.recommendedGroups.map((group) => (
                        <div className="ai-milestone-item" key={group.groupId}>
                          <div className="ai-match-top"><strong>{group.name}</strong><span className="ai-score-badge">{group.relevanceScore}%</span></div>
                          <p>{group.reason}</p>
                          <div className="ai-inline-between">
                            <small>{group.memberCount} members</small>
                            <button className="secondary-button ai-small-button" disabled={joinedGroupIds[group.groupId] || joiningGroupId === group.groupId} onClick={() => handleJoinGroup(group.groupId)}>
                              {joinedGroupIds[group.groupId] ? "Requested" : joiningGroupId === group.groupId ? "Sending..." : "Join Group"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : <p>No recommended learning groups right now.</p>}
                </article>

                <article className="ai-panel-card">
                  <span className="ai-eyebrow">HANDS-ON PRACTICE</span>
                  <h4>Recommended Assignments</h4>
                  {(recommendations.recommendedAssignments || []).length ? (
                    <div className="ai-stack">
                      {recommendations.recommendedAssignments.map((assignment) => (
                        <div className="ai-milestone-item" key={assignment.assignmentId}>
                          <div className="ai-match-top"><strong>{assignment.title}</strong><span className="ai-pill">{assignment.skillName}</span></div>
                          <p>{assignment.reason}</p>
                          <small>By {assignment.creatorName}{assignment.deadline ? ` · Due ${new Date(assignment.deadline).toLocaleDateString("en-IN")}` : ""}</small>
                        </div>
                      ))}
                    </div>
                  ) : <p>No pending community assignments matching your track right now.</p>}
                </article>
              </div>
            </>
          ) : (
            <div className="ai-empty-state"><p>No recommendations are available right now.</p></div>
          )}
        </section>
      )}

      {section === "roadmap" && (
        <section className="ai-hub">
          <div className="ai-section-head">
            <div>
              <span className="ai-eyebrow">PLAN · PRACTICE · PROGRESS</span>
              <h3>AI Learning Roadmap</h3>
              <p>Create a personalized learning path and track each milestone.</p>
            </div>
          </div>

          {roadmapError && <div className="login-alert"><AlertCircle size={16} />{roadmapError}</div>}
          {roadmapSavedMsg && <div className="ai-success-message"><CheckCircle2 size={16} />{roadmapSavedMsg}</div>}

          <div className="ai-roadmap-layout">
            <form className="ai-roadmap-form" onSubmit={(event) => handleGenerateRoadmap(event)}>
              <span className="ai-eyebrow">CUSTOMIZE YOUR PATH</span>
              <h4>What do you want to master?</h4>

              <div className="ai-quick-skills">
                {[...new Set([...learnSkills.map((item) => item.skill?.name).filter(Boolean), ...SUGGESTED_SKILLS])].slice(0, 8).map((name) => (
                  <button type="button" className="ai-quick-skill-chip" key={name} onClick={() => setRoadmapForm((prev) => ({ ...prev, skillName: name }))}>{name}</button>
                ))}
              </div>

              <label>Target Skill
                <input required minLength={2} maxLength={80} value={roadmapForm.skillName} onChange={(event) => setRoadmapForm((prev) => ({ ...prev, skillName: event.target.value }))} placeholder="e.g. React, Python, System Design" />
              </label>

              <div className="ai-form-two-col">
                <label>Current Level
                  <select value={roadmapForm.currentLevel} onChange={(event) => setRoadmapForm((prev) => ({ ...prev, currentLevel: event.target.value }))}>
                    <option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option>
                  </select>
                </label>
                <label>Target Level
                  <select value={roadmapForm.targetLevel} onChange={(event) => setRoadmapForm((prev) => ({ ...prev, targetLevel: event.target.value }))}>
                    <option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option>
                  </select>
                </label>
              </div>

              <div className="ai-form-two-col">
                <label>Hours / Week
                  <input type="number" min="1" max="40" required value={roadmapForm.weeklyHours} onChange={(event) => setRoadmapForm((prev) => ({ ...prev, weeklyHours: event.target.value }))} />
                </label>
                <label>Target Weeks
                  <input type="number" min="1" max="24" required value={roadmapForm.targetWeeks} onChange={(event) => setRoadmapForm((prev) => ({ ...prev, targetWeeks: event.target.value }))} />
                </label>
              </div>

              <label>Learning Goal (optional)
                <textarea rows={3} maxLength={300} value={roadmapForm.goal} onChange={(event) => setRoadmapForm((prev) => ({ ...prev, goal: event.target.value }))} placeholder="e.g. Build a full-stack portfolio project" />
              </label>

              <button type="submit" className="primary-button ai-generate-button" disabled={generatingRoadmap}>
                {generatingRoadmap ? <><Loader2 className="login-spinner" size={16} /> Generating...</> : <><Wand2 size={16} /> Generate AI Roadmap</>}
              </button>
            </form>

            <div className="ai-roadmap-results">
              {generatedRoadmap ? (
                <article className="ai-panel-card">
                  <div className="ai-section-head">
                    <div>
                      <span className="ai-eyebrow">GENERATED ROADMAP · {generatedRoadmap.estimatedWeeks} WEEKS · {generatedRoadmap.totalHours} HRS</span>
                      <h3>{generatedRoadmap.skillName} Mastery Path</h3>
                      <p>{generatedRoadmap.summary}</p>
                    </div>
                    <button className="primary-button" onClick={handleSaveRoadmap} disabled={savingRoadmap}>
                      {savingRoadmap ? "Saving..." : <><Award size={15} /> Save Roadmap</>}
                    </button>
                  </div>

                  {generatedRoadmap.missingPrerequisites?.length > 0 && (
                    <div className="ai-peer-tip"><Layers size={15} />Suggested prerequisites: <strong>{generatedRoadmap.missingPrerequisites.join(", ")}</strong></div>
                  )}

                  {(generatedRoadmap.phases || []).map((phase) => (
                    <div className="ai-phase-card" key={phase.phaseNumber}>
                      <span className="ai-eyebrow">PHASE {phase.phaseNumber} · {phase.durationWeeks} WEEKS</span>
                      <h4>{phase.title}</h4>
                      <p>{phase.focus}</p>
                      <div className="ai-stack">
                        {(phase.milestones || []).map((milestone, index) => (
                          <div className="ai-milestone-item" key={index}>
                            <div className="ai-match-top"><strong>{milestone.title}</strong><span className="ai-pill"><Clock3 size={11} /> ~{milestone.estimatedHours}h</span></div>
                            <p>{milestone.description}</p>
                            <small><strong>Deliverable:</strong> {milestone.deliverable}</small>
                            <small><strong>Peer swap topic:</strong> {milestone.sessionTopic}</small>
                          </div>
                        ))}
                      </div>
                      {phase.peerSwapTip && <div className="ai-peer-tip"><Users size={15} />{phase.peerSwapTip}</div>}
                    </div>
                  ))}

                  {(generatedRoadmap.matchingMentors || []).length > 0 && (
                    <div>
                      <h4>SkillSwap Mentors</h4>
                      <div className="ai-grid-2">
                        {generatedRoadmap.matchingMentors.map((mentor) => (
                          <div className="ai-milestone-item" key={mentor.userId}>
                            <strong>{mentor.name}</strong>
                            <p>Teaches {mentor.skillName}{mentor.proficiency ? ` (${mentor.proficiency.toLowerCase()})` : ""}</p>
                            {mentor.verified && <span className="ai-pill verified">Verified</span>}
                            <button className="secondary-button ai-small-button" onClick={() => onInspectPeer?.(mentor.userId)}>View Mentor</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ) : (
                <div className="ai-empty-state ai-roadmap-placeholder">
                  <MapIcon size={34} />
                  <h4>Your personalized roadmap will appear here</h4>
                  <p>Choose a skill, set your target level, and generate your learning plan.</p>
                </div>
              )}

              <article className="ai-panel-card">
                <span className="ai-eyebrow">YOUR LEARNING TRACKER</span>
                <h4>Saved Roadmaps & Milestones</h4>
                {progressLoading ? <div className="ai-loading"><Loader2 className="login-spinner" /> Loading progress...</div> : savedProgressList.length === 0 ? (
                  <p>No saved roadmaps yet. Generate one and save it to start tracking.</p>
                ) : (
                  <div className="ai-stack">
                    {savedProgressList.map((progress) => (
                      <div className="ai-progress-card" key={progress.progressId}>
                        <div className="ai-match-top">
                          <div><h4>{progress.skill?.name}</h4><small>{progress.learningGoal}</small></div>
                          <span className="ai-score-badge">{progress.progressPercentage}%</span>
                        </div>
                        <div className="ai-progress-bar-track"><div className="ai-progress-bar-fill" style={{ width: `${Math.min(100, Math.max(0, Number(progress.progressPercentage) || 0))}%` }} /></div>
                        {(progress.milestones || []).map((milestone) => {
                          const done = milestone.status === "COMPLETED";
                          return (
                            <button
                              type="button"
                              className={`ai-tracker-milestone-btn ${done ? "completed" : ""}`}
                              key={milestone.milestoneId}
                              disabled={togglingMilestoneId === milestone.milestoneId}
                              onClick={() => handleToggleMilestone(milestone.milestoneId)}
                            >
                              {togglingMilestoneId === milestone.milestoneId ? <Loader2 size={16} className="login-spinner" /> : done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                              <span><strong>{milestone.title}</strong>{milestone.description && <small>{milestone.description}</small>}</span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </div>
          </div>
        </section>
      )}

      {section === "sessions" && (
        <section className="ai-hub">
          <div className="ai-section-head">
            <div>
              <span className="ai-eyebrow">LEARN TOGETHER</span>
              <h3>Smart Session Recommendations</h3>
              <p>Suggested peer sessions based on compatibility and availability.</p>
            </div>
            <button className="secondary-button" onClick={loadSessionRecs} disabled={sessionRecsLoading}>
              <RefreshCw size={14} className={sessionRecsLoading ? "login-spinner" : ""} /> Refresh Slots
            </button>
          </div>

          {sessionRecsError && <div className="login-alert"><AlertCircle size={16} />{sessionRecsError}</div>}
          {sessionRecsLoading ? <div className="ai-loading"><Loader2 className="login-spinner" /> Checking mutual availability...</div> : sessionRecs ? (
            <>
              {sessionRecs.summary && <div className="ai-peer-tip"><CalendarClock size={16} />{sessionRecs.summary}</div>}
              {sessionItems.length === 0 ? (
                <div className="ai-empty-state"><CalendarClock size={30} /><h4>No session recommendations yet</h4><p>Connect with peers and add weekly availability to receive suggested sessions.</p></div>
              ) : (
                <div className="ai-grid-2">
                  {sessionItems.map((rec) => (
                    <article className="ai-match-card" key={rec.id}>
                      <div className="ai-match-top">
                        <div><span className="ai-pill mutual">{rec.focusSkill}</span><h4>{rec.title}</h4></div>
                        <span className="ai-score-badge">{rec.fitScore}% Fit</span>
                      </div>
                      <p>{rec.description}</p>
                      <div className="ai-badge-row">
                        <span className="ai-pill"><Users size={12} /> {rec.partner?.name || "SkillSwap Peer"}</span>
                        <span className="ai-pill">{rec.suggestedMode === "ONLINE" ? "Online" : "In-person"}</span>
                        {rec.recommendedSlot && <span className="ai-pill verified"><CalendarCheck size={12} />{formatDate(rec.recommendedSlot.scheduledAt)} · {rec.recommendedSlot.durationMinutes}m</span>}
                      </div>
                      {(rec.reasons || []).length > 0 && <ul className="ai-reasons-list">{rec.reasons.map((reason, index) => <li key={index}><CheckCircle2 size={14} />{reason}</li>)}</ul>}
                      <div className="ai-card-actions">
                        {rec.requiresConnection ? (
                          <button className="primary-button" disabled={!rec.partner?.userId || sentIds[rec.partner?.userId] || connectingIds[rec.partner?.userId]} onClick={() => handleConnect(rec.partner?.userId)}>
                            {connectingIds[rec.partner?.userId] ? "Sending..." : sentIds[rec.partner?.userId] ? "Request Sent" : "Connect First"}
                          </button>
                        ) : rec.canScheduleNow ? (
                          <button className="primary-button" disabled={!onQuickScheduleSession} onClick={() => onQuickScheduleSession?.(rec)}><CalendarCheck size={14} /> One-Click Schedule</button>
                        ) : (
                          <button className="secondary-button" disabled><CalendarClock size={14} /> Suggested Slot Only</button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          ) : <div className="ai-empty-state"><p>Session recommendations are unavailable right now.</p></div>}
        </section>
      )}
    </div>
  );
}
