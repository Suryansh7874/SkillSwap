
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import MessagesTab from "../components/dashboard/MessagesTab";
import SessionsTab from "../components/dashboard/SessionsTab";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Coins,
  Compass,
  Inbox,
  LayoutGrid,
  LogOut,
  Send,
  Sparkles,
  UserCircle2,
  Users,
  X,
   MessageCircle,
} from "lucide-react";
import { CalendarDays } from "lucide-react";
import Atmosphere from "../components/Atmosphere";
import DiscoverTab from "../components/dashboard/DiscoverTab";
import SkillCoinWallet from "../components/dashboard/SkillCoinWallet";
import PeerProfileModal from "../components/dashboard/PeerProfileModal";
import ProfileTab from "../components/dashboard/ProfileTab";
import SkillOverviewTab from "../components/dashboard/SkillOverviewTab";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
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
  { id: "discover", label: "Discover", icon: Compass },
  { id: "connections", label: "Connections", icon: Users },
  { id: "wallet", label: "SkillCoin Wallet", icon: Coins },
  { id: "profile", label: "Profile", icon: UserCircle2 },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "sessions", label: "Sessions", icon: CalendarDays },
];

/* =========================================
   CONNECTIONS TAB
========================================= */

const ConnectionsTab = ({ onGoToDiscover }) => {
  const connectionSections = [
    {
      title: "Sent Requests",
      description:
        "Students you've reached out to. Your connection journey starts here.",
      icon: Send,
      status: "Request sending available",
      detail:
        "You can send connection requests through Discover. Request history will be available when the backend supports it.",
    },
    {
      title: "Received Requests",
      description:
        "Students who want to connect and learn with you.",
      icon: Inbox,
      status: "Coming with backend support",
      detail:
        "Incoming requests and accept or reject actions require additional backend APIs.",
    },
    {
      title: "My Connections",
      description:
        "Your learning and teaching network.",
      icon: CheckCircle2,
      status: "Coming with backend support",
      detail:
        "Your accepted connections will appear here once connection management is supported by the backend.",
    },
  ];

  return (
    <div className="dash-connections">

      {/* HEADING */}

      <div className="dash-connections-heading">
        <div>
          <span className="dash-stat-label">
            YOUR NETWORK
          </span>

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

      {/* CONNECTION SECTIONS */}

      <div className="dash-connections-grid">
        {connectionSections.map((section) => {
          const Icon = section.icon;

          return (
            <article
              className="dash-card dash-connection-card"
              key={section.title}
            >
              <div className="dash-connection-icon">
                <Icon size={21} />
              </div>

              <div>
                <h3>{section.title}</h3>
                <p>{section.description}</p>
              </div>

              <div className="dash-empty-box">
                <span>{section.status}</span>
                <p>{section.detail}</p>
              </div>

              <button
                type="button"
                className="dash-connection-discover-btn"
                onClick={onGoToDiscover}
              >
                Explore students
                <ArrowRight size={15} />
              </button>
            </article>
          );
        })}
      </div>

      {/* BOTTOM CTA */}

      <div className="dash-card dash-connection-cta">
        <div className="dash-connection-cta-icon">
          <Users size={25} />
        </div>

        <div className="dash-connection-cta-copy">
          <h3>
            Your next learning partner is out there.
          </h3>

          <p>
            Explore student profiles, discover shared interests,
            and send connection requests.
          </p>
        </div>

        <button
          type="button"
          className="dash-connection-discover-btn"
          onClick={onGoToDiscover}
        >
          Explore students
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
};

/* =========================================
   MAIN DASHBOARD
========================================= */

const Dashboard = () => {
  const { isDark, toggleTheme } = useTheme();
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");
  const [skills, setSkills] = useState([]);
  const [skillsLoading, setSkillsLoading] = useState(true);
  const [quickMatches, setQuickMatches] = useState([]);
  const [communityTotal, setCommunityTotal] = useState(0);
  const [selectedPeerId, setSelectedPeerId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

const [notifications, setNotifications] = useState([
  {
    id: 1,
    type: "connection",
    title: "New learning opportunity!",
    message: "Explore students who share your learning interests.",
    time: "Just now",
    read: false,
  },
  {
    id: 2,
    type: "learning",
    title: "Complete your learning profile",
    message: "Add more skills to discover better matches.",
    time: "2 hours ago",
    read: false,
  },
  {
    id: 3,
    type: "system",
    title: "Welcome to SkillSwap!",
    message: "Start teaching and learning with your community.",
    time: "Yesterday",
    read: true,
  },
]);

const unreadCount = notifications.filter(
  (notification) => !notification.read
).length;

const markNotificationRead = (id) => {
  setNotifications((prev) =>
    prev.map((notification) =>
      notification.id === id
        ? { ...notification, read: true }
        : notification
    )
  );
};

const markAllNotificationsRead = () => {
  setNotifications((prev) =>
    prev.map((notification) => ({
      ...notification,
      read: true,
    }))
  );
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
  onClick={() => setNotificationsOpen((prev) => !prev)}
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
            ? `${unreadCount} unread notifications`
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
        onClick={markAllNotificationsRead}
      >
        <CheckCheck size={14} />
        Mark all as read
      </button>
    )}

    <div className="dash-notification-list">
      {notifications.length === 0 ? (
        <div className="dash-notification-empty">
          <Bell size={25} />
          <h4>No notifications yet</h4>
          <p>Updates from your learning community will appear here.</p>
        </div>
      ) : (
        notifications.map((notification) => (
          <button
            type="button"
            key={notification.id}
            className={`dash-notification-item ${
              notification.read ? "read" : "unread"
            }`}
            onClick={() => markNotificationRead(notification.id)}
          >
            <span className="dash-notification-icon">
              {notification.type === "connection" ? (
                <Users size={17} />
              ) : notification.type === "learning" ? (
                <Sparkles size={17} />
              ) : (
                <Inbox size={17} />
              )}
            </span>

            <span className="dash-notification-content">
              <strong>{notification.title}</strong>
              <span>{notification.message}</span>
              <small>{notification.time}</small>
            </span>

            {!notification.read && (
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
          />
        )}
        {activeTab === "sessions" && <SessionsTab />}

        {activeTab === "discover" && (
          <DiscoverTab
            onInspectPeer={setSelectedPeerId}
          />
        )}

        {activeTab === "connections" && (
          <ConnectionsTab
            onGoToDiscover={() =>
              setActiveTab("discover")
            }
          />
        )}
        {activeTab === "wallet" && (
  <SkillCoinWallet
    onExplore={() => setActiveTab("discover")}
  />
)}{activeTab === "messages" && <MessagesTab />}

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
