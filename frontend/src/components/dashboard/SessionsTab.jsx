import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Video,
  X,
} from "lucide-react";
import { getSmartSessionRecommendations } from "../../services/aiService";
import {
  acceptSessionInvitation,
  cancelSession,
  completeSession,
  createAvailabilitySlot,
  createSession,
  deleteAvailabilitySlot,
  getMyAvailability,
  getMySessions,
  getUserAvailability,
  rejectSessionInvitation,
  rescheduleSession,
} from "../../services/sessionService";
import "./SessionsTab.css";

const DAYS_OF_WEEK = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

const DAY_LABELS = {
  SUNDAY: "Sunday",
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
};

const EMPTY_SESSION_FORM = {
  title: "",
  description: "",
  receiverId: "",
  date: "",
  time: "",
  durationMinutes: "60",
  mode: "ONLINE",
  meetingLink: "",
  location: "",
};

const FILTERS = ["All", "Upcoming", "Pending"];

const pad2 = (num) => String(num).padStart(2, "0");

const getApiErrorMessage = (error, fallback = "Something went wrong.") => {
  const data = error?.response?.data;
  if (data?.message) return data.message;

  const formErr = data?.errors?.formErrors?.[0];
  if (formErr) return formErr;

  const fieldErrors = data?.errors?.fieldErrors;
  if (fieldErrors && typeof fieldErrors === "object") {
    const firstFieldMsg = Object.values(fieldErrors).flat().find(Boolean);
    if (firstFieldMsg) return firstFieldMsg;
  }

  return fallback;
};

// Convert a local weekly day + HH:MM slot into UTC slot(s) matching backend checkAvailability
const localSlotToUtcSlots = (dayOfWeek, startTime, endTime) => {
  const dayIndex = DAYS_OF_WEEK.indexOf(dayOfWeek);
  const [sH, sM] = startTime.split(":").map(Number);
  const [eH, eM] = endTime.split(":").map(Number);

  // 2026-01-04 is a Sunday
  const startLocal = new Date(2026, 0, 4 + dayIndex, sH, sM, 0, 0);
  const endLocal = new Date(2026, 0, 4 + dayIndex, eH, eM, 0, 0);

  const fmtUtc = (d) => `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
  const startUtcDay = DAYS_OF_WEEK[startLocal.getUTCDay()];
  const endUtcDay = DAYS_OF_WEEK[endLocal.getUTCDay()];
  const startUtcTime = fmtUtc(startLocal);
  const endUtcTime = fmtUtc(endLocal);

  if (startLocal.toISOString().slice(0, 10) === endLocal.toISOString().slice(0, 10)) {
    return [{ dayOfWeek: startUtcDay, startTime: startUtcTime, endTime: endUtcTime }];
  }

  const splitSlots = [];
  if (startUtcTime < "23:59") {
    splitSlots.push({
      dayOfWeek: startUtcDay,
      startTime: startUtcTime,
      endTime: "23:59",
    });
  }
  if (endUtcTime > "00:00") {
    splitSlots.push({
      dayOfWeek: endUtcDay,
      startTime: "00:00",
      endTime: endUtcTime,
    });
  }
  return splitSlots;
};

// Format a stored UTC availability slot into local day and time for display
const formatUtcSlotLocal = (slot) => {
  const dayIndex = DAYS_OF_WEEK.indexOf(slot.dayOfWeek);
  if (dayIndex === -1) {
    return `${slot.dayOfWeek} · ${slot.startTime} – ${slot.endTime}`;
  }

  const [sH, sM] = slot.startTime.split(":").map(Number);
  const [eH, eM] = slot.endTime.split(":").map(Number);

  const startDate = new Date(Date.UTC(2026, 0, 4 + dayIndex, sH, sM, 0, 0));
  const endDate = new Date(Date.UTC(2026, 0, 4 + dayIndex, eH, eM, 0, 0));

  const formatLocalTime = (d) =>
    d.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });

  const startDay = DAY_LABELS[DAYS_OF_WEEK[startDate.getDay()]];
  const endDay = DAY_LABELS[DAYS_OF_WEEK[endDate.getDay()]];

  if (startDate.getDay() === endDate.getDay()) {
    return `${startDay} · ${formatLocalTime(startDate)} – ${formatLocalTime(endDate)}`;
  }

  return `${startDay} ${formatLocalTime(startDate)} – ${endDay} ${formatLocalTime(endDate)}`;
};

const toLocalDateInput = (date) => {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

const toLocalTimeInput = (date) => {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "S";

const isActiveSession = (session) =>
  session.status !== "CANCELLED" && session.status !== "COMPLETED";

export default function SessionsTab({
  currentUser = null,
  connections = [],
  loading = false,
  sessionDraft = null,
  onClearSessionDraft = null,
}) {
  const [sessions, setSessions] = useState([]);
  const [completedTotal, setCompletedTotal] = useState(0);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [pageSuccess, setPageSuccess] = useState("");
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [myAvailability, setMyAvailability] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [availabilityForm, setAvailabilityForm] = useState({
    dayOfWeek: "MONDAY",
    startTime: "18:00",
    endTime: "20:00",
  });
  const [availabilityError, setAvailabilityError] = useState("");
  const [availabilitySubmitting, setAvailabilitySubmitting] = useState(false);

  const [activeFilter, setActiveFilter] = useState("All");
  const [showForm, setShowForm] = useState(() => Boolean(sessionDraft));
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  const [form, setForm] = useState(() => {
    if (!sessionDraft) {
      return { ...EMPTY_SESSION_FORM };
    }
    const slotDate = sessionDraft.recommendedSlot?.scheduledAt
      ? new Date(sessionDraft.recommendedSlot.scheduledAt)
      : null;
    return {
      title: sessionDraft.title || "",
      description: sessionDraft.description || "",
      receiverId: sessionDraft.partner?.userId || "",
      date: slotDate ? toLocalDateInput(slotDate) : "",
      time: slotDate ? toLocalTimeInput(slotDate) : "",
      durationMinutes: String(
        sessionDraft.recommendedSlot?.durationMinutes || 60
      ),
      mode: sessionDraft.suggestedMode || "ONLINE",
      meetingLink: "",
      location: "",
    };
  });
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  const [partnerAvailability, setPartnerAvailability] = useState([]);
  const [partnerAvailabilityLoading, setPartnerAvailabilityLoading] =
    useState(() => Boolean(sessionDraft?.partner?.userId));

  const [detailError, setDetailError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [cancellingSessionId, setCancellingSessionId] = useState(null);
  const [rescheduleMode, setRescheduleMode] = useState(false);
  const [rescheduleForm, setRescheduleForm] = useState({
    date: "",
    time: "",
    durationMinutes: "60",
  });

  const [aiSessionRecs, setAiSessionRecs] = useState(null);
  const [aiSessionRecsLoading, setAiSessionRecsLoading] = useState(true);

  const applySessionsResponse = useCallback(
    (rawList) => {
      const list = Array.isArray(rawList) ? rawList : [];
      setCompletedTotal(list.filter((s) => s.status === "COMPLETED").length);
      setSessions(
        list.filter((s) => {
          if (!isActiveSession(s)) return false;
          const myPart = s.participants?.find(
            (p) => p.userId === currentUser?.userId
          );
          return myPart?.status !== "REJECTED";
        })
      );
    },
    [currentUser?.userId]
  );

  const loadSessions = useCallback(async () => {
    try {
      const res = await getMySessions();
      setPageError("");
      applySessionsResponse(res.data);
    } catch (err) {
      setPageError(getApiErrorMessage(err, "Failed to load sessions."));
    } finally {
      setSessionsLoading(false);
    }
  }, [applySessionsResponse]);

  const loadMyAvailability = useCallback(async () => {
    try {
      const res = await getMyAvailability();
      setMyAvailability(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to load availability:", err);
    } finally {
      setAvailabilityLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([getMySessions(), getMyAvailability()])
      .then(([sessionsRes, availRes]) => {
        if (!active) return;
        setPageError("");
        applySessionsResponse(sessionsRes.data);
        setMyAvailability(Array.isArray(availRes.data) ? availRes.data : []);
      })
      .catch((err) => {
        if (!active) return;
        setPageError(getApiErrorMessage(err, "Failed to load sessions."));
      })
      .finally(() => {
        if (!active) return;
        setSessionsLoading(false);
        setAvailabilityLoading(false);
      });

    getSmartSessionRecommendations()
      .then((data) => {
        if (active) setAiSessionRecs(data);
      })
      .catch(() => {
        if (active) setAiSessionRecs(null);
      })
      .finally(() => {
        if (active) setAiSessionRecsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applySessionsResponse]);

  // Keep current time fresh so "Mark Completed" unlocks automatically once a session ends
  useEffect(() => {
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  // Close active modal on Escape
  useEffect(() => {
    if (!showForm && !showAvailabilityModal && !selectedSessionId) return;

    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (showForm && !creating) {
        setShowForm(false);
        onClearSessionDraft?.();
      } else if (showAvailabilityModal && !availabilitySubmitting) {
        setShowAvailabilityModal(false);
      } else if (selectedSessionId && !actionLoading) {
        setSelectedSessionId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    showForm,
    creating,
    showAvailabilityModal,
    availabilitySubmitting,
    selectedSessionId,
    actionLoading,
    onClearSessionDraft,
  ]);

  const applyRecommendationToForm = useCallback((rec) => {
    if (!rec) return;
    const slotDate = rec.recommendedSlot?.scheduledAt
      ? new Date(rec.recommendedSlot.scheduledAt)
      : null;
    setFormError("");
    setForm({
      title: rec.title || "",
      description: rec.description || "",
      receiverId: rec.partner?.userId || "",
      date: slotDate ? toLocalDateInput(slotDate) : "",
      time: slotDate ? toLocalTimeInput(slotDate) : "",
      durationMinutes: String(rec.recommendedSlot?.durationMinutes || 60),
      mode: rec.suggestedMode || "ONLINE",
      meetingLink: "",
      location: "",
    });
    setPartnerAvailability([]);
    setPartnerAvailabilityLoading(Boolean(rec.partner?.userId));
    setShowForm(true);
  }, []);

  // Fetch selected partner's availability when choosing partner in modal
  useEffect(() => {
    if (!showForm || !form.receiverId) {
      return;
    }

    let cancelled = false;
    getUserAvailability(form.receiverId)
      .then((res) => {
        if (!cancelled) {
          setPartnerAvailability(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch(() => {
        if (!cancelled) setPartnerAvailability([]);
      })
      .finally(() => {
        if (!cancelled) setPartnerAvailabilityLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showForm, form.receiverId]);

  const enrichSession = (session) => {
    const isOrganizer = session.organizerId === currentUser?.userId;
    const myParticipant = session.participants?.find(
      (p) => p.userId === currentUser?.userId
    );
    const partnerParticipant = session.participants?.find(
      (p) => p.userId !== currentUser?.userId
    );

    const partnerUser =
      partnerParticipant?.user || session.organizer || { name: "Partner" };
    const startDate = new Date(session.scheduledAt);
    const endDate = new Date(
      startDate.getTime() + session.durationMinutes * 60_000
    );

    let displayStatus = "Accepted";
    if (session.status === "CANCELLED") {
      displayStatus = "Cancelled";
    } else if (session.status === "COMPLETED") {
      displayStatus = "Completed";
    } else if (
      myParticipant?.status === "REJECTED" ||
      partnerParticipant?.status === "REJECTED"
    ) {
      displayStatus = "Rejected";
    } else if (
      myParticipant?.status === "INVITED" ||
      partnerParticipant?.status === "INVITED"
    ) {
      displayStatus = "Pending";
    }

    return {
      ...session,
      isOrganizer,
      myParticipant,
      partnerParticipant,
      partnerName: partnerUser.name || "Learning Partner",
      initials: getInitials(partnerUser.name || "S"),
      startDate,
      endDate,
      isPastEnd: endDate.getTime() <= nowTick,
      displayStatus,
    };
  };

  const enrichedSessions = sessions.map(enrichSession);
  const selectedSession =
    enrichedSessions.find((s) => s.sessionId === selectedSessionId) || null;

  const now = new Date(nowTick);
  const today = toLocalDateInput(now);

  const filteredSessions = enrichedSessions.filter((session) => {
    if (activeFilter === "All") return true;

    if (activeFilter === "Upcoming") {
      return (
        session.status === "SCHEDULED" &&
        ["Accepted", "Pending"].includes(session.displayStatus) &&
        session.endDate >= now
      );
    }

    if (activeFilter === "Pending") {
      return session.displayStatus === "Pending";
    }

    return session.displayStatus === activeFilter;
  });

  const upcomingCount = enrichedSessions.filter(
    (session) =>
      session.status === "SCHEDULED" &&
      ["Accepted", "Pending"].includes(session.displayStatus) &&
      session.endDate >= now
  ).length;

  const closeCreateModal = () => {
    if (creating) return;
    setShowForm(false);
    setFormError("");
    onClearSessionDraft?.();
  };

  const openCreateModal = () => {
    setFormError("");
    setForm({ ...EMPTY_SESSION_FORM });
    setPartnerAvailability([]);
    setPartnerAvailabilityLoading(false);
    onClearSessionDraft?.();
    setShowForm(true);
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    setFormError("");
    setPageSuccess("");

    if (form.title.trim().length < 3) {
      setFormError("Session title must be at least 3 characters.");
      return;
    }

    if (!form.receiverId) {
      setFormError("Please choose a learning partner.");
      return;
    }

    if (!form.date || !form.time) {
      setFormError("Please select a valid date and time.");
      return;
    }

    const scheduledLocal = new Date(`${form.date}T${form.time}:00`);
    if (Number.isNaN(scheduledLocal.getTime()) || scheduledLocal <= new Date()) {
      setFormError("Session must be scheduled in the future.");
      return;
    }

    if (form.mode === "ONLINE" && !form.meetingLink.trim()) {
      setFormError("Meeting link is required for online sessions.");
      return;
    }

    if (form.mode === "OFFLINE" && !form.location.trim()) {
      setFormError("Location is required for offline sessions.");
      return;
    }

    const payload = {
      receiverId: form.receiverId,
      title: form.title.trim(),
      ...(form.description.trim()
        ? { description: form.description.trim() }
        : {}),
      scheduledAt: scheduledLocal.toISOString(),
      durationMinutes: Number(form.durationMinutes),
      mode: form.mode,
      ...(form.mode === "ONLINE"
        ? { meetingLink: form.meetingLink.trim() }
        : { location: form.location.trim() }),
    };

    setCreating(true);
    try {
      await createSession(payload);
      await loadSessions();
      setForm({ ...EMPTY_SESSION_FORM });
      setShowForm(false);
      setActiveFilter("All");
      onClearSessionDraft?.();
      setPageSuccess("Session invitation sent successfully.");
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to schedule session."));
    } finally {
      setCreating(false);
    }
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();
    setAvailabilityError("");

    if (availabilityForm.startTime >= availabilityForm.endTime) {
      setAvailabilityError("End time must be after start time.");
      return;
    }

    const utcSlots = localSlotToUtcSlots(
      availabilityForm.dayOfWeek,
      availabilityForm.startTime,
      availabilityForm.endTime
    );

    setAvailabilitySubmitting(true);
    try {
      for (const slot of utcSlots) {
        await createAvailabilitySlot(slot);
      }
    } catch (err) {
      setAvailabilityError(
        getApiErrorMessage(err, "Failed to add availability slot.")
      );
    } finally {
      await loadMyAvailability();
      setAvailabilitySubmitting(false);
    }
  };

  const handleDeleteAvailability = async (availabilityId) => {
    setAvailabilityError("");
    try {
      await deleteAvailabilitySlot(availabilityId);
      setMyAvailability((prev) =>
        prev.filter((item) => item.availabilityId !== availabilityId)
      );
    } catch (err) {
      setAvailabilityError(
        getApiErrorMessage(err, "Failed to remove availability slot.")
      );
    }
  };

  const openSessionDetails = (session) => {
    setDetailError("");
    setRescheduleMode(false);
    setRescheduleForm({
      date: toLocalDateInput(session.startDate),
      time: toLocalTimeInput(session.startDate),
      durationMinutes: String(session.durationMinutes),
    });
    setSelectedSessionId(session.sessionId);
  };

  const runDetailAction = async (actionFn, closeAfter = false) => {
    setDetailError("");
    setPageSuccess("");
    setActionLoading(true);
    try {
      await actionFn();
      await loadSessions();
      if (closeAfter) {
        setSelectedSessionId(null);
      }
    } catch (err) {
      setDetailError(getApiErrorMessage(err, "Unable to update session."));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelAndRemove = async (sessionId) => {
    setDetailError("");
    setPageError("");
    setPageSuccess("");
    setActionLoading(true);
    setCancellingSessionId(sessionId);
    try {
      await cancelSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
      setSelectedSessionId(null);
      setPageSuccess("Session cancelled and removed from your schedule.");
    } catch (err) {
      const msg = getApiErrorMessage(err, "Unable to cancel session.");
      if (selectedSessionId === sessionId) {
        setDetailError(msg);
      } else {
        setPageError(msg);
      }
    } finally {
      setActionLoading(false);
      setCancellingSessionId(null);
    }
  };

  const handleDeclineAndRemove = async (sessionId) => {
    setDetailError("");
    setPageError("");
    setPageSuccess("");
    setActionLoading(true);
    setCancellingSessionId(sessionId);
    try {
      await rejectSessionInvitation(sessionId);
      setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
      setSelectedSessionId(null);
      setPageSuccess("Session invitation declined and removed from your schedule.");
    } catch (err) {
      const msg = getApiErrorMessage(err, "Unable to decline invitation.");
      if (selectedSessionId === sessionId) {
        setDetailError(msg);
      } else {
        setPageError(msg);
      }
    } finally {
      setActionLoading(false);
      setCancellingSessionId(null);
    }
  };

  const handleCompleteAndRemove = async (sessionId) => {
    setDetailError("");
    setPageSuccess("");
    setActionLoading(true);
    try {
      await completeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
      setCompletedTotal((prev) => prev + 1);
      setSelectedSessionId(null);
      setPageSuccess("Session completed and removed from your active schedule.");
    } catch (err) {
      setDetailError(getApiErrorMessage(err, "Unable to complete session."));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSession) return;

    const scheduledLocal = new Date(
      `${rescheduleForm.date}T${rescheduleForm.time}:00`
    );
    if (Number.isNaN(scheduledLocal.getTime()) || scheduledLocal <= new Date()) {
      setDetailError("New session time must be in the future.");
      return;
    }

    await runDetailAction(async () => {
      await rescheduleSession(selectedSession.sessionId, {
        scheduledAt: scheduledLocal.toISOString(),
        durationMinutes: Number(rescheduleForm.durationMinutes),
      });
      setRescheduleMode(false);
    });
  };

  const formatDate = (date) =>
    date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  const formatTime = (date) =>
    date.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });

  const visibleAiRecs =
    aiSessionRecs?.recommendations?.filter((r) => !r.requiresConnection).slice(0, 3) ||
    [];

  return (
    <div className="sessions-page">
      {/* HEADER */}
      <div className="sessions-heading">
        <div>
          <span className="sessions-eyebrow">
            LEARN TOGETHER, GROW TOGETHER
          </span>
          <h1>Learning Sessions</h1>
          <p>
            Set your weekly availability, schedule sessions with peers, and
            track active invitations.
          </p>
        </div>

        <div className="sessions-heading-actions">
          <button
            type="button"
            className="sessions-availability-btn"
            onClick={() => {
              setAvailabilityError("");
              setShowAvailabilityModal(true);
            }}
          >
            <CalendarClock size={17} />
            Availability ({myAvailability.length})
          </button>

          <button
            type="button"
            className="sessions-create-btn"
            onClick={openCreateModal}
            disabled={loading || connections.length === 0}
            title={
              connections.length === 0
                ? "Connect with students before scheduling"
                : "Schedule a learning session"
            }
          >
            <Plus size={18} />
            Schedule Session
          </button>
        </div>
      </div>

      {/* AVAILABILITY REMINDER */}
      {!availabilityLoading && myAvailability.length === 0 && (
        <div className="sessions-notice-banner">
          <div>
            <strong>Set your weekly availability first</strong>
            <p>
              SkillSwap checks your available hours when creating or accepting
              session invitations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAvailabilityModal(true)}
          >
            Add Availability
          </button>
        </div>
      )}

      {pageError && (
        <div className="sessions-alert" role="alert">
          <AlertCircle size={17} />
          <span>{pageError}</span>
        </div>
      )}

      {pageSuccess && (
        <div className="sessions-success-banner" role="status">
          <CheckCircle2 size={17} />
          <span>{pageSuccess}</span>
          <button
            type="button"
            onClick={() => setPageSuccess("")}
            aria-label="Dismiss notice"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* STATS */}
      <div className="sessions-stats">
        <div className="sessions-stat-card">
          <div className="sessions-stat-icon orange">
            <CalendarDays size={21} />
          </div>
          <div>
            <span>Active Sessions</span>
            <strong>{enrichedSessions.length}</strong>
          </div>
        </div>

        <div className="sessions-stat-card">
          <div className="sessions-stat-icon gold">
            <Clock3 size={21} />
          </div>
          <div>
            <span>Upcoming Sessions</span>
            <strong>{upcomingCount}</strong>
          </div>
        </div>

        <div className="sessions-stat-card">
          <div className="sessions-stat-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Completed Sessions</span>
            <strong>{completedTotal}</strong>
          </div>
        </div>
      </div>

      {/* SMART SESSION RECOMMENDATIONS */}
      {!aiSessionRecsLoading && visibleAiRecs.length > 0 && (
        <section className="ai-session-strip" aria-label="Suggested next sessions">
          <div className="ai-session-strip-head">
            <div>
              <span className="sessions-eyebrow ai-session-eyebrow">
                <Sparkles size={13} />
                SMART SESSION RECOMMENDATIONS
              </span>
              <h2>Suggested Next Sessions</h2>
              {aiSessionRecs?.summary && <p>{aiSessionRecs.summary}</p>}
            </div>
          </div>

          <div className="ai-session-rec-grid">
            {visibleAiRecs.map((rec) => (
              <article className="ai-session-rec-card" key={rec.id}>
                <div className="ai-match-top">
                  <span className="ai-pill mutual">{rec.focusSkill}</span>
                  <span className="ai-score-badge">{rec.fitScore}% Fit</span>
                </div>

                <h4>{rec.title}</h4>
                <p>{rec.description}</p>

                <div className="ai-badge-row">
                  <span className="ai-pill">With {rec.partner.name}</span>
                  {rec.recommendedSlot && (
                    <span className="ai-pill verified">
                      {new Date(
                        rec.recommendedSlot.scheduledAt
                      ).toLocaleString("en-IN", {
                        weekday: "short",
                        day: "2-digit",
                        month: "short",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  className="sessions-submit-btn ai-session-book-btn"
                  onClick={() => applyRecommendationToForm(rec)}
                >
                  <CalendarCheck size={15} />
                  Schedule This Session
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* SESSIONS SECTION */}
      <div className="sessions-section">
        <div className="sessions-section-heading">
          <div>
            <h2>Your Sessions</h2>
            <p>
              Keep track of your scheduled and pending peer sessions. Completed
              and cancelled sessions are cleared automatically.
            </p>
          </div>
          <CalendarCheck size={23} />
        </div>

        {/* FILTERS */}
        <div className="sessions-filters">
          {FILTERS.map((filter) => (
            <button
              type="button"
              key={filter}
              className={activeFilter === filter ? "active" : ""}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* SESSION CARDS */}
        {sessionsLoading ? (
          <div className="sessions-empty">
            <Loader2 size={30} className="sessions-spinner" />
            <p>Loading your sessions...</p>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="sessions-empty">
            <CalendarDays size={36} />

            <h3>
              {enrichedSessions.length === 0
                ? "No active sessions"
                : "No sessions found"}
            </h3>

            <p>
              {enrichedSessions.length === 0
                ? "Connect with students, set your availability, and schedule your next learning session!"
                : "Try another filter or schedule a new learning session."}
            </p>

            <button
              type="button"
              onClick={openCreateModal}
              disabled={loading || connections.length === 0}
              title={
                connections.length === 0
                  ? "Connect with students before scheduling"
                  : "Schedule a learning session"
              }
            >
              <Plus size={16} />
              {connections.length === 0
                ? "Connect with students first"
                : "Schedule a session"}
            </button>
          </div>
        ) : (
          <div className="sessions-grid">
            {filteredSessions.map((session) => (
              <article className="session-card" key={session.sessionId}>
                <div className="session-card-top">
                  <span
                    className={`session-status ${session.displayStatus.toLowerCase()}`}
                  >
                    {session.displayStatus}
                  </span>

                  <span className="session-type">
                    {session.isOrganizer ? "Host" : "Invited"} ·{" "}
                    {session.mode === "ONLINE" ? "Online" : "In-person"}
                  </span>
                </div>

                <div className="session-card-icon">
                  <BookOpen size={22} />
                </div>

                <h3>{session.title}</h3>
                {session.description && (
                  <p className="session-skill">{session.description}</p>
                )}

                <div className="session-partner">
                  <div className="session-avatar">{session.initials}</div>

                  <div>
                    <span>
                      {session.isOrganizer ? "Invited peer" : "Organizer"}
                    </span>
                    <strong>{session.partnerName}</strong>
                  </div>
                </div>

                <div className="session-meta">
                  <div>
                    <CalendarDays size={16} />
                    <span>{formatDate(session.startDate)}</span>
                  </div>

                  <div>
                    <Clock3 size={16} />
                    <span>
                      {formatTime(session.startDate)} · {session.durationMinutes}{" "}
                      min
                    </span>
                  </div>

                  <div>
                    {session.mode === "ONLINE" ? (
                      <>
                        <Video size={16} />
                        <span>
                          {session.meetingLink
                            ? "Online meeting link ready"
                            : "Online session"}
                        </span>
                      </>
                    ) : (
                      <>
                        <MapPin size={16} />
                        <span>{session.location || "In-person"}</span>
                      </>
                    )}
                  </div>
                </div>

                {session.isPastEnd && session.status === "SCHEDULED" && (
                  <div className="session-past-badge">
                    <UserCheck size={14} />
                    <span>
                      {session.isOrganizer
                        ? "Session ended · Ready to mark completed"
                        : "Session time has ended"}
                    </span>
                  </div>
                )}

                <div className="session-card-actions">
                  <button
                    type="button"
                    className="session-details-btn"
                    onClick={() => openSessionDetails(session)}
                    disabled={cancellingSessionId === session.sessionId}
                  >
                    View Details <ArrowRight size={16} />
                  </button>

                  {session.isOrganizer && session.status === "SCHEDULED" && (
                    <button
                      type="button"
                      className="session-card-cancel-btn"
                      onClick={() => handleCancelAndRemove(session.sessionId)}
                      disabled={cancellingSessionId === session.sessionId}
                    >
                      {cancellingSessionId === session.sessionId ? (
                        <>
                          <Loader2 size={14} className="sessions-spinner" />
                          Cancelling...
                        </>
                      ) : (
                        <>
                          <X size={14} />
                          Cancel
                        </>
                      )}
                    </button>
                  )}

                  {!session.isOrganizer &&
                    session.status === "SCHEDULED" &&
                    session.myParticipant?.status === "INVITED" && (
                      <button
                        type="button"
                        className="session-card-cancel-btn"
                        onClick={() =>
                          handleDeclineAndRemove(session.sessionId)
                        }
                        disabled={cancellingSessionId === session.sessionId}
                      >
                        {cancellingSessionId === session.sessionId ? (
                          <>
                            <Loader2 size={14} className="sessions-spinner" />
                            Declining...
                          </>
                        ) : (
                          <>
                            <X size={14} />
                            Decline
                          </>
                        )}
                      </button>
                    )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* CREATE SESSION MODAL */}
      {showForm && (
        <div className="sessions-modal-overlay" onClick={closeCreateModal}>
          <form
            className="sessions-modal"
            onSubmit={handleCreateSession}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sessions-modal-heading">
              <div>
                <span className="sessions-eyebrow">NEW SESSION</span>
                <h2>Schedule a Session</h2>
              </div>

              <button
                type="button"
                onClick={closeCreateModal}
                aria-label="Close"
                disabled={creating}
              >
                <X size={21} />
              </button>
            </div>

            {formError && (
              <div className="sessions-alert" role="alert">
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <label>
              Session title
              <input
                required
                minLength={3}
                maxLength={100}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. React Hooks Masterclass"
                disabled={creating}
              />
            </label>

            <label>
              Topic / Description (optional)
              <textarea
                rows={2}
                maxLength={1000}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="What will you cover in this session?"
                disabled={creating}
              />
            </label>

            <label>
              Learning partner
              <select
                required
                value={form.receiverId}
                onChange={(e) => {
                  const nextReceiverId = e.target.value;
                  setForm({ ...form, receiverId: nextReceiverId });
                  setPartnerAvailability([]);
                  setPartnerAvailabilityLoading(Boolean(nextReceiverId));
                }}
                disabled={loading || connections.length === 0 || creating}
              >
                <option value="">
                  {loading
                    ? "Loading connections..."
                    : connections.length === 0
                    ? "No connections available"
                    : "Choose a connection"}
                </option>

                {connections.map((connection) => (
                  <option
                    key={connection.connectionId}
                    value={connection.user.userId}
                  >
                    {connection.user.name}
                  </option>
                ))}
              </select>
            </label>

            {form.receiverId && (
              <div className="sessions-partner-avail">
                <strong>Partner&apos;s weekly availability:</strong>
                {partnerAvailabilityLoading ? (
                  <span>Checking availability...</span>
                ) : partnerAvailability.length === 0 ? (
                  <span>No availability slots added yet.</span>
                ) : (
                  <ul className="sessions-avail-chips">
                    {partnerAvailability.map((slot) => (
                      <li key={slot.availabilityId}>
                        {formatUtcSlotLocal(slot)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="sessions-form-row">
              <label>
                Date
                <input
                  type="date"
                  required
                  min={today}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  disabled={creating}
                />
              </label>

              <label>
                Time
                <input
                  type="time"
                  required
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  disabled={creating}
                />
              </label>
            </div>

            <div className="sessions-form-row">
              <label>
                Duration
                <select
                  value={form.durationMinutes}
                  onChange={(e) =>
                    setForm({ ...form, durationMinutes: e.target.value })
                  }
                  disabled={creating}
                >
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                  <option value="90">90 minutes</option>
                  <option value="120">120 minutes</option>
                </select>
              </label>

              <label>
                Mode
                <select
                  value={form.mode}
                  onChange={(e) => setForm({ ...form, mode: e.target.value })}
                  disabled={creating}
                >
                  <option value="ONLINE">Online</option>
                  <option value="OFFLINE">In-person</option>
                </select>
              </label>
            </div>

            {form.mode === "ONLINE" ? (
              <label>
                Meeting link
                <input
                  type="url"
                  required
                  value={form.meetingLink}
                  onChange={(e) =>
                    setForm({ ...form, meetingLink: e.target.value })
                  }
                  placeholder="https://meet.google.com/abc-defg-hij"
                  disabled={creating}
                />
              </label>
            ) : (
              <label>
                Location
                <input
                  type="text"
                  required
                  maxLength={300}
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="e.g. Central Library, Room 204"
                  disabled={creating}
                />
              </label>
            )}

            <button
              type="submit"
              className="sessions-submit-btn"
              disabled={creating}
            >
              {creating ? (
                <>
                  <Loader2 size={17} className="sessions-spinner" />
                  Scheduling...
                </>
              ) : (
                <>
                  <CalendarCheck size={17} />
                  Create Session
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* AVAILABILITY MODAL */}
      {showAvailabilityModal && (
        <div
          className="sessions-modal-overlay"
          onClick={() => {
            if (!availabilitySubmitting) setShowAvailabilityModal(false);
          }}
        >
          <div
            className="sessions-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sessions-modal-heading">
              <div>
                <span className="sessions-eyebrow">WEEKLY SCHEDULE</span>
                <h2>Manage Availability</h2>
              </div>

              <button
                type="button"
                onClick={() => setShowAvailabilityModal(false)}
                aria-label="Close"
                disabled={availabilitySubmitting}
              >
                <X size={21} />
              </button>
            </div>

            {availabilityError && (
              <div className="sessions-alert" role="alert">
                <AlertCircle size={16} />
                <span>{availabilityError}</span>
              </div>
            )}

            <form
              className="availability-form"
              onSubmit={handleAddAvailability}
            >
              <label>
                Day of week
                <select
                  value={availabilityForm.dayOfWeek}
                  onChange={(e) =>
                    setAvailabilityForm({
                      ...availabilityForm,
                      dayOfWeek: e.target.value,
                    })
                  }
                  disabled={availabilitySubmitting}
                >
                  {DAYS_OF_WEEK.map((day) => (
                    <option key={day} value={day}>
                      {DAY_LABELS[day]}
                    </option>
                  ))}
                </select>
              </label>

              <div className="sessions-form-row">
                <label>
                  Start time
                  <input
                    type="time"
                    required
                    value={availabilityForm.startTime}
                    onChange={(e) =>
                      setAvailabilityForm({
                        ...availabilityForm,
                        startTime: e.target.value,
                      })
                    }
                    disabled={availabilitySubmitting}
                  />
                </label>

                <label>
                  End time
                  <input
                    type="time"
                    required
                    value={availabilityForm.endTime}
                    onChange={(e) =>
                      setAvailabilityForm({
                        ...availabilityForm,
                        endTime: e.target.value,
                      })
                    }
                    disabled={availabilitySubmitting}
                  />
                </label>
              </div>

              <button
                type="submit"
                className="sessions-submit-btn"
                disabled={availabilitySubmitting}
              >
                {availabilitySubmitting ? (
                  <>
                    <Loader2 size={17} className="sessions-spinner" />
                    Adding slot...
                  </>
                ) : (
                  <>
                    <Plus size={17} />
                    Add Availability Slot
                  </>
                )}
              </button>
            </form>

            <div className="availability-list">
              <h3>Your current slots</h3>
              {myAvailability.length === 0 ? (
                <p className="availability-empty">
                  No availability slots added yet.
                </p>
              ) : (
                <ul>
                  {myAvailability.map((slot) => (
                    <li key={slot.availabilityId}>
                      <span>{formatUtcSlotLocal(slot)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteAvailability(slot.availabilityId)
                        }
                        aria-label="Remove availability slot"
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SESSION DETAILS MODAL */}
      {selectedSession && (
        <div
          className="sessions-modal-overlay"
          onClick={() => {
            if (!actionLoading) setSelectedSessionId(null);
          }}
        >
          <div
            className="sessions-modal session-details-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sessions-modal-heading">
              <div>
                <span className="sessions-eyebrow">SESSION DETAILS</span>
                <h2>{selectedSession.title}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSessionId(null)}
                aria-label="Close"
                disabled={actionLoading}
              >
                <X size={21} />
              </button>
            </div>

            {detailError && (
              <div className="sessions-alert" role="alert">
                <AlertCircle size={16} />
                <span>{detailError}</span>
              </div>
            )}

            {selectedSession.description && (
              <div className="session-detail-row">
                <BookOpen size={18} />
                <span>{selectedSession.description}</span>
              </div>
            )}

            <div className="session-detail-row">
              <Users size={18} />
              <span>
                {selectedSession.partnerName} (
                {selectedSession.isOrganizer ? "Invited peer" : "Organizer"})
              </span>
            </div>

            <div className="session-detail-row">
              <CalendarDays size={18} />
              <span>{formatDate(selectedSession.startDate)}</span>
            </div>

            <div className="session-detail-row">
              <Clock3 size={18} />
              <span>
                {formatTime(selectedSession.startDate)} ·{" "}
                {selectedSession.durationMinutes} minutes
              </span>
            </div>

            <div className="session-detail-row">
              {selectedSession.mode === "ONLINE" ? (
                <>
                  <Video size={18} />
                  {selectedSession.meetingLink ? (
                    <a
                      href={selectedSession.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="session-meeting-link"
                    >
                      Join online meeting <ExternalLink size={14} />
                    </a>
                  ) : (
                    <span>Online session</span>
                  )}
                </>
              ) : (
                <>
                  <MapPin size={18} />
                  <span>{selectedSession.location || "In-person"}</span>
                </>
              )}
            </div>

            <div className="session-detail-status">
              Status: <strong>{selectedSession.displayStatus}</strong>
              {selectedSession.partnerParticipant && (
                <span className="session-detail-substatus">
                  {" "}
                  · Partner status:{" "}
                  {selectedSession.partnerParticipant.status.toLowerCase()}
                </span>
              )}
            </div>

            {/* RESCHEDULE FORM */}
            {rescheduleMode && (
              <form
                className="session-reschedule-form"
                onSubmit={handleRescheduleSubmit}
              >
                <div className="sessions-form-row">
                  <label>
                    New date
                    <input
                      type="date"
                      required
                      min={today}
                      value={rescheduleForm.date}
                      onChange={(e) =>
                        setRescheduleForm({
                          ...rescheduleForm,
                          date: e.target.value,
                        })
                      }
                      disabled={actionLoading}
                    />
                  </label>
                  <label>
                    New time
                    <input
                      type="time"
                      required
                      value={rescheduleForm.time}
                      onChange={(e) =>
                        setRescheduleForm({
                          ...rescheduleForm,
                          time: e.target.value,
                        })
                      }
                      disabled={actionLoading}
                    />
                  </label>
                </div>

                <label>
                  Duration
                  <select
                    value={rescheduleForm.durationMinutes}
                    onChange={(e) =>
                      setRescheduleForm({
                        ...rescheduleForm,
                        durationMinutes: e.target.value,
                      })
                    }
                    disabled={actionLoading}
                  >
                    <option value="30">30 minutes</option>
                    <option value="45">45 minutes</option>
                    <option value="60">60 minutes</option>
                    <option value="90">90 minutes</option>
                    <option value="120">120 minutes</option>
                  </select>
                </label>

                <div className="session-reschedule-actions">
                  <button
                    type="submit"
                    className="sessions-submit-btn"
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Saving..." : "Save New Time"}
                  </button>
                  <button
                    type="button"
                    className="session-secondary-btn"
                    onClick={() => setRescheduleMode(false)}
                    disabled={actionLoading}
                  >
                    Cancel Edit
                  </button>
                </div>
              </form>
            )}

            {/* DETAIL ACTIONS */}
            <div className="session-detail-actions">
              {!selectedSession.isOrganizer &&
                selectedSession.status === "SCHEDULED" &&
                selectedSession.myParticipant?.status === "INVITED" && (
                  <>
                    <button
                      type="button"
                      className="sessions-submit-btn"
                      disabled={actionLoading}
                      onClick={() =>
                        runDetailAction(() =>
                          acceptSessionInvitation(selectedSession.sessionId)
                        )
                      }
                    >
                      <CheckCircle2 size={17} />
                      Accept Invitation
                    </button>

                    <button
                      type="button"
                      className="session-cancel-btn"
                      disabled={actionLoading}
                      onClick={() =>
                        handleDeclineAndRemove(selectedSession.sessionId)
                      }
                    >
                      Decline Invitation
                    </button>
                  </>
                )}

              {selectedSession.isOrganizer &&
                selectedSession.status === "SCHEDULED" && (
                  <>
                    {!rescheduleMode && (
                      <button
                        type="button"
                        className="session-secondary-btn"
                        disabled={actionLoading}
                        onClick={() => setRescheduleMode(true)}
                      >
                        <CalendarClock size={17} />
                        Reschedule Session
                      </button>
                    )}

                    <button
                      type="button"
                      className="sessions-submit-btn"
                      disabled={actionLoading || !selectedSession.isPastEnd}
                      title={
                        selectedSession.isPastEnd
                          ? "Mark this session as completed and clear it from your schedule"
                          : "Available after the scheduled end time"
                      }
                      onClick={() =>
                        handleCompleteAndRemove(selectedSession.sessionId)
                      }
                    >
                      <CheckCircle2 size={17} />
                      {selectedSession.isPastEnd
                        ? "Mark Completed"
                        : "Mark Completed (after session ends)"}
                    </button>

                    <button
                      type="button"
                      className="session-cancel-btn"
                      disabled={actionLoading}
                      onClick={() =>
                        handleCancelAndRemove(selectedSession.sessionId)
                      }
                    >
                      Cancel Session
                    </button>
                  </>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
