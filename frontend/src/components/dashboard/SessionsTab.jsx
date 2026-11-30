
import { useState } from "react";
import {
  CalendarDays,
  Clock3,
  Plus,
  Video,
  BookOpen,
  CheckCircle2,
  X,
  Users,
  ArrowRight,
  GraduationCap,
  CalendarCheck,
} from "lucide-react";
import "./SessionsTab.css";

const INITIAL_SESSIONS = [
  {
    id: 1,
    title: "React Hooks Masterclass",
    skill: "React Development",
    partner: "Aarav Sharma",
    initials: "AS",
    date: "2026-12-04",
    time: "10:00",
    duration: "60",
    status: "Accepted",
    type: "Learning",
  },
  {
    id: 2,
    title: "UI Design Fundamentals",
    skill: "UI/UX Design",
    partner: "Priya Verma",
    initials: "PV",
    date: "2026-12-06",
    time: "14:00",
    duration: "45",
    status: "Pending",
    type: "Teaching",
  },
  {
    id: 3,
    title: "Python Basics",
    skill: "Python Programming",
    partner: "Rohan Gupta",
    initials: "RG",
    date: "2026-11-25",
    time: "11:00",
    duration: "60",
    status: "Completed",
    type: "Learning",
  },
];

const CONNECTIONS = [
  "Aarav Sharma",
  "Priya Verma",
  "Rohan Gupta",
];

export default function SessionsTab() {
  const [sessions, setSessions] = useState(INITIAL_SESSIONS);
  const [activeFilter, setActiveFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);

  const [form, setForm] = useState({
    title: "",
    skill: "",
    partner: "",
    date: "",
    time: "",
    duration: "60",
    type: "Learning",
  });

  const filters = ["All", "Upcoming", "Pending", "Completed"];

  const filteredSessions = sessions.filter((session) => {
    if (activeFilter === "All") return true;
    if (activeFilter === "Upcoming")
      return ["Accepted", "Pending"].includes(session.status);
    return session.status === activeFilter;
  });

  const updateStatus = (id, status) => {
    setSessions((previous) =>
      previous.map((session) =>
        session.id === id ? { ...session, status } : session
      )
    );
    setSelectedSession(null);
  };

  const createSession = (e) => {
    e.preventDefault();

    const newSession = {
      ...form,
      id: Date.now(),
      initials: form.partner
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      status: "Pending",
    };

    setSessions((previous) => [newSession, ...previous]);
    setForm({
      title: "",
      skill: "",
      partner: "",
      date: "",
      time: "",
      duration: "60",
      type: "Learning",
    });
    setShowForm(false);
    setActiveFilter("All");
  };

  const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const formatTime = (time) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":");
    const date = new Date();
    date.setHours(Number(hours), Number(minutes));
    return date.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const today = new Date().toLocaleDateString("en-CA");

  const upcomingCount = sessions.filter(
    (session) =>
      ["Accepted", "Pending"].includes(session.status) &&
      session.date >= today
  ).length;

  const completedCount = sessions.filter(
    (session) => session.status === "Completed"
  ).length;

  return (
    <div className="sessions-page">
      <div className="sessions-heading">
        <div>
          <span className="sessions-eyebrow">LEARN TOGETHER, GROW TOGETHER</span>
          <h1>Learning Sessions</h1>
          <p>Plan your learning journey and manage your sessions.</p>
        </div>

        <button
          className="sessions-create-btn"
          onClick={() => setShowForm(true)}
        >
          <Plus size={18} />
          Schedule Session
        </button>
      </div>

      <div className="sessions-stats">
        <div className="sessions-stat-card">
          <div className="sessions-stat-icon orange">
            <CalendarDays size={21} />
          </div>
          <div>
            <span>Total Sessions</span>
            <strong>{sessions.length}</strong>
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
            <strong>{completedCount}</strong>
          </div>
        </div>
      </div>

      <div className="sessions-section">
        <div className="sessions-section-heading">
          <div>
            <h2>Your Sessions</h2>
            <p>Keep track of your teaching and learning activities.</p>
          </div>
          <CalendarCheck size={23} />
        </div>

        <div className="sessions-filters">
          {filters.map((filter) => (
            <button
              key={filter}
              className={activeFilter === filter ? "active" : ""}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="sessions-grid">
          {filteredSessions.map((session) => (
            <article className="session-card" key={session.id}>
              <div className="session-card-top">
                <span
                  className={`session-status ${session.status.toLowerCase()}`}
                >
                  {session.status}
                </span>
                <span className="session-type">{session.type}</span>
              </div>

              <div className="session-card-icon">
                <BookOpen size={22} />
              </div>

              <h3>{session.title}</h3>
              <p className="session-skill">{session.skill}</p>

              <div className="session-partner">
                <div className="session-avatar">{session.initials}</div>
                <div>
                  <span>Learning partner</span>
                  <strong>{session.partner}</strong>
                </div>
              </div>

              <div className="session-meta">
                <div>
                  <CalendarDays size={16} />
                  {formatDate(session.date)}
                </div>
                <div>
                  <Clock3 size={16} />
                  {formatTime(session.time)} · {session.duration} min
                </div>
              </div>

              <button
                className="session-details-btn"
                onClick={() => setSelectedSession(session)}
              >
                View Details <ArrowRight size={16} />
              </button>
            </article>
          ))}
        </div>

        {filteredSessions.length === 0 && (
          <div className="sessions-empty">
            <CalendarDays size={36} />
            <h3>No sessions found</h3>
            <p>Try another filter or schedule a new learning session.</p>
            <button onClick={() => setShowForm(true)}>
              Schedule your first session
            </button>
          </div>
        )}
      </div>

      {showForm && (
        <div className="sessions-modal-overlay">
          <form className="sessions-modal" onSubmit={createSession}>
            <div className="sessions-modal-heading">
              <div>
                <span className="sessions-eyebrow">NEW SESSION</span>
                <h2>Schedule a Session</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <label>
              Session title
              <input
                required
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="e.g. React Hooks Masterclass"
              />
            </label>

            <label>
              Skill
              <input
                required
                value={form.skill}
                onChange={(e) =>
                  setForm({ ...form, skill: e.target.value })
                }
                placeholder="e.g. React Development"
              />
            </label>

            <label>
              Learning partner
              <select
                required
                value={form.partner}
                onChange={(e) =>
                  setForm({ ...form, partner: e.target.value })
                }
              >
                <option value="">Choose a connection</option>
                {CONNECTIONS.map((connection) => (
                  <option key={connection} value={connection}>
                    {connection}
                  </option>
                ))}
              </select>
            </label>

            <div className="sessions-form-row">
              <label>
                Date
                <input
                  type="date"
                  required
                  min={today}
                  value={form.date}
                  onChange={(e) =>
                    setForm({ ...form, date: e.target.value })
                  }
                />
              </label>

              <label>
                Time
                <input
                  type="time"
                  required
                  value={form.time}
                  onChange={(e) =>
                    setForm({ ...form, time: e.target.value })
                  }
                />
              </label>
            </div>

            <label>
              Duration
              <select
                value={form.duration}
                onChange={(e) =>
                  setForm({ ...form, duration: e.target.value })
                }
              >
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
              </select>
            </label>

            <label>
              Session type
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value })
                }
              >
                <option value="Learning">Learning</option>
                <option value="Teaching">Teaching</option>
              </select>
            </label>

            <button type="submit" className="sessions-submit-btn">
              <CalendarCheck size={17} />
              Create Session
            </button>
          </form>
        </div>
      )}

      {selectedSession && (
        <div className="sessions-modal-overlay">
          <div className="sessions-modal session-details-modal">
            <div className="sessions-modal-heading">
              <div>
                <span className="sessions-eyebrow">SESSION DETAILS</span>
                <h2>{selectedSession.title}</h2>
              </div>
              <button
                onClick={() => setSelectedSession(null)}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <div className="session-detail-row">
              <BookOpen size={18} />
              <span>{selectedSession.skill}</span>
            </div>
            <div className="session-detail-row">
              <Users size={18} />
              <span>{selectedSession.partner}</span>
            </div>
            <div className="session-detail-row">
              <CalendarDays size={18} />
              <span>{formatDate(selectedSession.date)}</span>
            </div>
            <div className="session-detail-row">
              <Clock3 size={18} />
              <span>
                {formatTime(selectedSession.time)} · {selectedSession.duration} minutes
              </span>
            </div>

            <div className="session-detail-status">
              Status: <strong>{selectedSession.status}</strong>
            </div>

            <div className="session-detail-actions">
              {selectedSession.status === "Pending" && (
                <button
                  className="sessions-submit-btn"
                  onClick={() =>
                    updateStatus(selectedSession.id, "Accepted")
                  }
                >
                  Accept Session
                </button>
              )}

              {selectedSession.status === "Accepted" && (
                <button
                  className="sessions-submit-btn"
                  onClick={() =>
                    updateStatus(selectedSession.id, "Completed")
                  }
                >
                  <CheckCircle2 size={17} />
                  Mark Completed
                </button>
              )}

              {selectedSession.status !== "Completed" && (
                <button
                  className="session-cancel-btn"
                  onClick={() =>
                    updateStatus(selectedSession.id, "Cancelled")
                  }
                >
                  Cancel Session
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <p className="sessions-demo-note">
        <GraduationCap size={15} />
        Demo mode · Session changes are stored temporarily in this page.
      </p>
    </div>
  );
}
