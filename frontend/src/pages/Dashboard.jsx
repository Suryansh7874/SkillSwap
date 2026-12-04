
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import MessagesTab from "../components/dashboard/MessagesTab";
import SessionsTab from "../components/dashboard/SessionsTab";
import AICoachTab from "../components/dashboard/AICoachTab";
import LearningGroupsTab from "../components/dashboard/LearningGroupsTab";
import SkillVerificationTab from "../components/dashboard/SkillVerificationTab";
import LearningProgressTab from "../components/dashboard/LearningProgressTab";
import {
  getIncomingRequests,
  getOutgoingRequests,
  getConnectedUsers,
  acceptConnectionRequest,
  rejectConnectionRequest,
  removeConnection,
} from "../services/connectionService";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Compass,
  Inbox,
  LayoutGrid,
  LogOut,
  Send,
  Sparkles,
  UserCircle2,
    ShieldCheck,
  ClipboardList,
  ChartNoAxesCombined,
  Users,
  Wand2,
  X,
   MessageCircle,
} from "lucide-react";
import { CalendarDays } from "lucide-react";
import Atmosphere from "../components/Atmosphere";
import DiscoverTab from "../components/dashboard/DiscoverTab";
import PeerProfileModal from "../components/dashboard/PeerProfileModal";
import ProfileTab from "../components/dashboard/ProfileTab";
import SkillOverviewTab from "../components/dashboard/SkillOverviewTab";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import AssignmentsTab from "../components/dashboard/AssignmentsTab";
import {
  getMyNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notificationService";
import {
  addMySkill,
  deleteMySkill,
  discoverSkills,
  getMySkills,
} from "../services/skillService";

import "./Login.css";
import "./Register.css";
import "./Dashboard.css";

const TABS = [
  { id: "overview", label: "My Skills", icon: LayoutGrid },
  { id: "ai-coach", label: "AI Coach", icon: Wand2 },
  { id: "discover", label: "Discover", icon: Compass },
  { id: "connections", label: "Connections", icon: Users },
  { id: "profile", label: "Profile", icon: UserCircle2 },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "sessions", label: "Sessions", icon: CalendarDays },
  { id: "verification", label: "Skill Verification", icon: ShieldCheck },
{ id: "groups", label: "Learning Groups", icon: Users },
{ id: "assignments", label: "Assignments", icon: ClipboardList },
{ id: "progress", label: "Learning Progress", icon: ChartNoAxesCombined },
];

/* =========================================
   CONNECTIONS TAB
========================================= */


const ConnectionsTab = ({
  onGoToDiscover,
  incomingRequests = [],
  outgoingRequests = [],
  connections = [],
  onAccept,
  onReject,
  onRemove,
  loading = false,
  processingId = null,
}) => {
  const [activeSection, setActiveSection] = useState("connections");

  const connectionSections = [
    {
      id: "connections",
      title: "My Connections",
      count: connections.length,
      icon: CheckCircle2,
    },
    {
      id: "incoming",
      title: "Received Requests",
      count: incomingRequests.length,
      icon: Inbox,
    },
    {
      id: "outgoing",
      title: "Sent Requests",
      count: outgoingRequests.length,
      icon: Send,
    },
  ];

  const activeItems =
    activeSection === "connections"
      ? connections
      : activeSection === "incoming"
      ? incomingRequests
      : outgoingRequests;

  const getStudent = (item) => {
    if (activeSection === "connections") return item.user;
    if (activeSection === "incoming") return item.sender;
    return item.receiver;
  };

  return (
    <div className="dash-connections">
      <div className="dash-connections-heading">
        <div>
          <span className="dash-stat-label">YOUR NETWORK</span>
          <h2>Grow your learning circle.</h2>
          <p>
            Connect with students, exchange knowledge,
            and grow together.
          </p>
        </div>

        <button
          type="button"
          className="dash-connection-discover-btn"
          onClick={onGoToDiscover}
        >
          <Compass size={16} />
          Discover students
          <ArrowRight size={15} />
        </button>
      </div>

      <div className="dash-connections-grid">
        {connectionSections.map((section) => {
          const Icon = section.icon;

          return (
            <button
              type="button"
              key={section.id}
              className={`dash-card dash-connection-card ${
                activeSection === section.id ? "active" : ""
              }`}
              onClick={() => setActiveSection(section.id)}
            >
              <div className="dash-connection-icon">
                <Icon size={21} />
              </div>

              <div>
                <h3>{section.title}</h3>
                <p>
                  {section.id === "connections"
                    ? "Students in your learning network."
                    : section.id === "incoming"
                    ? "Students who want to connect with you."
                    : "Students you've sent requests to."}
                </p>
              </div>

              <div className="dash-connection-count">
                {section.count}
              </div>

              <span>
                {activeSection === section.id
                  ? "Currently viewing"
                  : "View details"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="dash-card dash-connection-list">
        <div className="dash-connection-list-heading">
          <div>
            <h3>
              {connectionSections.find(
                (section) => section.id === activeSection
              )?.title}
            </h3>
            <p>
              {activeItems.length}{" "}
              {activeItems.length === 1 ? "student" : "students"}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="dash-empty-box">
            Loading connections...
          </div>
        ) : activeItems.length === 0 ? (
          <div className="dash-empty-box">
            <h3>
              {activeSection === "connections"
                ? "Your network starts here"
                : activeSection === "incoming"
                ? "No received requests"
                : "No sent requests"}
            </h3>
            <p>
              {activeSection === "connections"
                ? "Discover students and build your learning network."
                : "There is nothing to show here right now."}
            </p>

            <button
              type="button"
              className="dash-connection-discover-btn"
              onClick={onGoToDiscover}
            >
              Discover students
              <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <div className="dash-connection-students">
            {activeItems.map((item) => {
              const student = getStudent(item);
              if (!student) return null;

              const isProcessing =
                processingId === item.connectionId;

              return (
                <article
                  className="dash-connection-student"
                  key={item.connectionId}
                >
                  <div className="dash-connection-student-avatar">
                    {student.profilePicture ? (
                      <img
                        src={student.profilePicture}
                        alt={student.name}
                      />
                    ) : (
                      <span>
                        {student.name?.charAt(0)?.toUpperCase() || "S"}
                      </span>
                    )}
                  </div>

                  <div className="dash-connection-student-info">
                    <h4>{student.name}</h4>
                    <p>
                      {student.department || "Student"}
                      {student.college
                        ? ` · ${student.college}`
                        : ""}
                    </p>
                    {student.bio && <span>{student.bio}</span>}
                  </div>

                  {activeSection === "incoming" && (
                    <div className="dash-connection-actions">
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => onAccept(item.connectionId)}
                      >
                        {isProcessing ? "Please wait..." : "Accept"}
                      </button>

                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => onReject(item.connectionId)}
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  {activeSection === "connections" && (
                    <button
                      type="button"
                      className="dash-connection-remove"
                      disabled={isProcessing}
                      onClick={() => onRemove(item.connectionId)}
                    >
                      {isProcessing ? "Please wait..." : "Remove"}
                    </button>
                  )}

                  {activeSection === "outgoing" && (
                    <span className="dash-connection-pending">
                      Pending
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};




const formatNotificationTime = (isoDate) => {
  if (!isoDate) return "";
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
};

const getNotificationTargetTab = (type) => {
  if (!type) return null;
  if (type.startsWith("CONNECTION_")) return "connections";
  if (type.startsWith("SESSION_")) return "sessions";
  if (type === "NEW_MESSAGE") return "messages";
  if (type === "VERIFICATION_REVIEWED") return "profile";
  if (type.startsWith("GROUP_JOIN_") || type.startsWith("ASSIGNMENT_")) {
    return "ai-coach";
  }
  return null;
};

/* =========================================
   MAIN DASHBOARD
========================================= */



const Dashboard = () => {
  const { isDark, toggleTheme } = useTheme();
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");
  const [aiInitialSection, setAiInitialSection] = useState("matches");
  const [sessionDraft, setSessionDraft] = useState(null);
  const [skills, setSkills] = useState([]);
  const [skillsLoading, setSkillsLoading] = useState(true);
  const [quickMatches, setQuickMatches] = useState([]);
  const [communityTotal, setCommunityTotal] = useState(0);
  const [incomingRequests, setIncomingRequests] = useState([]);
const [outgoingRequests, setOutgoingRequests] = useState([]);
const [connections, setConnections] = useState([]);

const [connectionsLoading, setConnectionsLoading] = useState(true);
const [processingConnectionId, setProcessingConnectionId] = useState(null);
  const [selectedPeerId, setSelectedPeerId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    try {
      const [listRes, count] = await Promise.all([
        getMyNotifications({ page: 1, limit: 20 }),
        getUnreadNotificationCount(),
      ]);
      setNotifications(listRes.notifications || []);
      setUnreadCount(count);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialNotifications() {
      try {
        const [listRes, count] = await Promise.all([
          getMyNotifications({ page: 1, limit: 20 }),
          getUnreadNotificationCount(),
        ]);
        if (!cancelled) {
          setNotifications(listRes.notifications || []);
          setUnreadCount(count);
        }
      } catch (err) {
        console.error("Failed to load notifications:", err);
      }
    }

    fetchInitialNotifications();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      setNotifications((prev) =>
        prev.map((item) =>
          item.notificationId === notification.notificationId
            ? { ...item, isRead: true }
            : item
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      try {
        await markNotificationAsRead(notification.notificationId);
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
      }
    }

    const targetTab = getNotificationTargetTab(notification.type);
    if (targetTab) {
      setActiveTab(targetTab);
      setNotificationsOpen(false);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const previousUnread = unreadCount;
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);

    try {
      await markAllNotificationsAsRead();
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
      setUnreadCount(previousUnread);
      loadNotifications();
    }
  };
  /* LOAD DASHBOARD DATA */

  useEffect(() => {
    let cancelled = false;

    async function loadDashboardData() {
      setSkillsLoading(true);

      try {
        const [mySkillsData, discoverData] = await Promise.all([
          getMySkills(),
          discoverSkills({ page: 1, limit: 4 }),
        ]);

        if (!cancelled) {
          setSkills(mySkillsData);
          setQuickMatches(discoverData.skills || []);
          setCommunityTotal(discoverData.total || 0);
        }
      } catch (err) {
        if (!cancelled) {
          setActionError(
            err.response?.data?.message ||
              "Some dashboard data could not be loaded."
          );
        }
      } finally {
        if (!cancelled) {
          setSkillsLoading(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, []);

const loadConnections = async () => {
  setConnectionsLoading(true);

  try {
    const [incomingData, outgoingData, connectedData] =
      await Promise.all([
        getIncomingRequests(),
        getOutgoingRequests(),
        getConnectedUsers(),
      ]);

    setIncomingRequests(incomingData.data || []);
    setOutgoingRequests(outgoingData.data || []);
    setConnections(connectedData.data || []);
  } catch (err) {
    console.error("Failed to load connections:", err);
    setActionError(
      err.response?.data?.message ||
        "Unable to load connection data."
    );
  } finally {
    setConnectionsLoading(false);
  }
};

const handleAcceptConnection = async (connectionId) => {
  setProcessingConnectionId(connectionId);

  try {
    await acceptConnectionRequest(connectionId);
    await loadConnections();
  } catch (err) {
    setActionError(
      err.response?.data?.message ||
        "Failed to accept connection request."
    );
  } finally {
    setProcessingConnectionId(null);
  }
};

const handleRejectConnection = async (connectionId) => {
  setProcessingConnectionId(connectionId);

  try {
    await rejectConnectionRequest(connectionId);
    await loadConnections();
  } catch (err) {
    setActionError(
      err.response?.data?.message ||
        "Failed to reject connection request."
    );
  } finally {
    setProcessingConnectionId(null);
  }
};

const handleRemoveConnection = async (connectionId) => {
  setProcessingConnectionId(connectionId);

  try {
    await removeConnection(connectionId);
    await loadConnections();
  } catch (err) {
    setActionError(
      err.response?.data?.message ||
        "Failed to remove connection."
    );
  } finally {
    setProcessingConnectionId(null);
  }
};


useEffect(() => {
  loadConnections();
}, []);


  /* ADD SKILL */

  const handleAddSkill = async (payload) => {
    const created = await addMySkill(payload);
    setSkills((prev) => [created, ...prev]);
  };

  /* DELETE SKILL */

  const handleDeleteSkill = async (userSkillId) => {
    setActionError("");

    try {
      await deleteMySkill(userSkillId);

      setSkills((prev) =>
        prev.filter(
          (item) => item.userSkillId !== userSkillId
        )
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          "Failed to remove skill."
      );
    }
  };

  /* LOGOUT */

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  /* CLOSE PROFILE MODAL */

  const handleCloseModal = useCallback(() => {
    setSelectedPeerId(null);
  }, []);

  /* DASHBOARD STATS */

  const firstName =
    user?.name?.split(" ")[0] || "Learner";

  const teachCount = skills.filter(
    (s) => s.skillType === "TEACH"
  ).length;

  const learnCount = skills.filter(
    (s) => s.skillType === "LEARN"
  ).length;

  return (
    <main
      className={
        isDark
          ? "app dark dash-page"
          : "app dash-page"
      }
    >
      <Atmosphere />

      {/* =================================
          TOP NAVBAR
      ================================= */}

      <header className="dash-navbar">

        <Link
          to="/"
          className="brand login-brand"
          aria-label="SkillSwap home"
        >
          <span className="brand-icon">S</span>
          Skill<span>Swap</span>
          <span className="brand-dot">.</span>
        </Link>

        <nav
          className="dash-nav-tabs"
          aria-label="Dashboard sections"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                className={
                  activeTab === tab.id
                    ? "dash-tab active"
                    : "dash-tab"
                }
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="dash-nav-actions">

          <button
            type="button"
            className="theme-button"
            onClick={toggleTheme}
            aria-label={`Switch to ${
              isDark ? "light" : "dark"
            } mode`}
            title={`Switch to ${
              isDark ? "light" : "dark"
            } mode`}
          >
            {isDark ? "☀" : "☾"}
          </button>
          <button
  type="button"
  className="dash-notification-btn"
  onClick={() => {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    if (next) {
      loadNotifications();
    }
  }}
  aria-label="Notifications"
  aria-expanded={notificationsOpen}
>
  <Bell size={19} />

  {unreadCount > 0 && (
    <span className="dash-notification-count">
      {unreadCount}
    </span>
  )}
</button>
{notificationsOpen && (
  <div className="dash-notification-panel">
    <div className="dash-notification-header">
      <div>
        <h3>Notifications</h3>
        <span>
          {unreadCount > 0
            ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
            : "You're all caught up!"}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setNotificationsOpen(false)}
        aria-label="Close notifications"
      >
        <X size={17} />
      </button>
    </div>

    {unreadCount > 0 && (
      <button
        type="button"
        className="dash-mark-all-read"
        onClick={handleMarkAllNotificationsRead}
      >
        <CheckCheck size={14} />
        Mark all as read
      </button>
    )}

    <div className="dash-notification-list">
      {notificationsLoading && notifications.length === 0 ? (
        <div className="dash-notification-empty">
          <Bell size={25} />
          <h4>Loading notifications...</h4>
          <p>Fetching your latest community updates.</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="dash-notification-empty">
          <Bell size={25} />
          <h4>No notifications yet</h4>
          <p>Updates from your learning community will appear here.</p>
        </div>
      ) : (
        notifications.map((notification) => (
          <button
            type="button"
            key={notification.notificationId}
            className={`dash-notification-item ${
              notification.isRead ? "read" : "unread"
            }`}
            onClick={() => handleNotificationClick(notification)}
          >
            <span className="dash-notification-icon">
              {notification.type?.startsWith("CONNECTION_") ? (
                <Users size={17} />
              ) : notification.type?.startsWith("SESSION_") ? (
                <CalendarDays size={17} />
              ) : notification.type === "NEW_MESSAGE" ? (
                <MessageCircle size={17} />
              ) : notification.type === "VERIFICATION_REVIEWED" ? (
                <Sparkles size={17} />
              ) : (
                <Inbox size={17} />
              )}
            </span>

            <span className="dash-notification-content">
              <strong>{notification.title}</strong>
              <span>{notification.message}</span>
              <small>{formatNotificationTime(notification.createdAt)}</small>
            </span>

            {!notification.isRead && (
              <span className="dash-notification-dot" />
            )}
          </button>
        ))
      )}
    </div>
  </div>
)}

          <button
            type="button"
            className="dash-user-chip"
            onClick={() => setActiveTab("profile")}
            title="Edit profile"
          >
            {user?.profilePicture && !avatarFailed ? (
              <img
                src={user.profilePicture}
                alt={user.name}
                className="dash-avatar dash-avatar-xs"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <span className="dash-avatar dash-avatar-xs dash-avatar-fallback">
                {firstName.charAt(0).toUpperCase()}
              </span>
            )}

            <span>{firstName}</span>
          </button>

          <button
            type="button"
            className="dash-logout-btn"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={15} />
            <span>Log out</span>
          </button>

        </div>
      </header>

      {/* =================================
          MOBILE TABS
      ================================= */}

      <nav
        className="dash-mobile-tabs"
        aria-label="Dashboard mobile navigation"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              className={
                activeTab === tab.id
                  ? "dash-tab active"
                  : "dash-tab"
              }
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* =================================
          MAIN CONTAINER
      ================================= */}

      <section className="dash-container">

        {/* WELCOME BANNER */}

       {activeTab === "overview" && (
  <div className="dash-hero">

          <div className="dash-hero-copy">

            <div className="eyebrow dash-eyebrow">
              <Sparkles size={13} />
              YOUR LEARNING UNIVERSE
            </div>

            <h1>
              Welcome back,{" "}
              <span className="hero-highlight">
                {firstName}
              </span>
              <span className="orange-dot">.</span>
            </h1>

            <p>
              {user?.college || user?.department
                ? [
                    user.college,
                    user.department,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : "Organize what you teach, track what you want to learn, and connect with peers."}
            </p>

          </div>

          {/* DASHBOARD STATS */}

          <div className="dash-stats-grid">

            <div className="dash-stat-card">
              <span className="dash-stat-label">
                TEACHING
              </span>

              <strong>{teachCount}</strong>
              <small>skills shared</small>
            </div>

            <div className="dash-stat-card">
              <span className="dash-stat-label">
                LEARNING
              </span>

              <strong>{learnCount}</strong>
              <small>goals active</small>
            </div>

            <div className="dash-stat-card">
              <span className="dash-stat-label">
                COMMUNITY
              </span>

              <strong>{communityTotal}</strong>
              <small>peer listings</small>
            </div>

                  </div>
        </div>
       )}
       
        {/* GLOBAL ERROR */}

        {actionError && (
          <div
            className="login-alert dash-global-alert"
            role="alert"
          >
            <span>{actionError}</span>
          </div>
        )}

        {/* =================================
            TAB CONTENT
        ================================= */}

        {activeTab === "overview" && (
          <SkillOverviewTab
            skills={skills}
            skillsLoading={skillsLoading}
            quickMatches={quickMatches}
            onAddSkill={handleAddSkill}
            onDeleteSkill={handleDeleteSkill}
            onGoToDiscover={() =>
              setActiveTab("discover")
            }
            onInspectPeer={setSelectedPeerId}
            onOpenAICoach={(aiSection) => {
              setAiInitialSection(aiSection || "matches");
              setActiveTab("ai-coach");
            }}
          />
        )}
        {activeTab === "ai-coach" && (
          <AICoachTab
            skills={skills}
            section={aiInitialSection}
            onSectionChange={setAiInitialSection}
            onInspectPeer={setSelectedPeerId}
            onNavigateTab={(tabId) => setActiveTab(tabId)}
            onAddLearningSkill={handleAddSkill}
            onConnectionsChanged={loadConnections}
            onQuickScheduleSession={(rec) => {
              setSessionDraft(rec);
              setActiveTab("sessions");
            }}
          />
        )}
       {activeTab === "sessions" && (
  <SessionsTab
    currentUser={user}
    connections={connections}
    loading={connectionsLoading}
    sessionDraft={sessionDraft}
    onClearSessionDraft={() => setSessionDraft(null)}
  />
)}

        {activeTab === "discover" && (
          <DiscoverTab
            onInspectPeer={setSelectedPeerId}
            connections={connections}
            incomingRequests={incomingRequests}
            outgoingRequests={outgoingRequests}
            onConnectionsChanged={loadConnections}
          />
        )}

      {activeTab === "connections" && (
  <ConnectionsTab
    onGoToDiscover={() => setActiveTab("discover")}
    incomingRequests={incomingRequests}
    outgoingRequests={outgoingRequests}
    connections={connections}
    loading={connectionsLoading}
    processingId={processingConnectionId}
    onAccept={handleAcceptConnection}
    onReject={handleRejectConnection}
    onRemove={handleRemoveConnection}
  />
)}
        {activeTab === "messages" && (
  <MessagesTab
    currentUser={user}
    connections={connections}
    loading={connectionsLoading}
  />
)}

        {activeTab === "profile" && (
          <ProfileTab
            key={user?.userId || "profile"}
            user={user}
            onProfileUpdated={(updated) => {
              setAvatarFailed(false);
              updateUser(updated);
            }}
          />
        )}
        {activeTab === "verification" && <SkillVerificationTab />}

{activeTab === "groups" && <LearningGroupsTab />}
{activeTab === "assignments" && <AssignmentsTab />}
{activeTab === "progress" && <LearningProgressTab />}

      </section>

      {/* PROFILE MODAL */}

      {selectedPeerId && (
        <PeerProfileModal
          userId={selectedPeerId}
          onClose={handleCloseModal}
        />
      )}

    </main>
  );
};

export default Dashboard;
