import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Inbox,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageCircle,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import Atmosphere from "../components/Atmosphere";
import AdminAnalyticsTab from "../components/admin/AdminAnalyticsTab";
import AdminGroupsTab from "../components/admin/AdminGroupsTab";
import AdminSettingsTab from "../components/admin/AdminSettingsTab";
import AdminSkillsTab from "../components/admin/AdminSkillsTab";
import AdminUsersTab from "../components/admin/AdminUsersTab";
import AdminVerificationsTab from "../components/admin/AdminVerificationsTab";
import SessionsTab from "../components/dashboard/SessionsTab";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { fetchPlatformSnapshot } from "../services/adminService";
import { getConnectedUsers } from "../services/connectionService";
import {
  getMyNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notificationService";
import "./Login.css";
import "./Dashboard.css";
import "./AdminDashboard.css";

const NAV_ITEMS = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Verifications", icon: FileCheck2 },
  { name: "Users", icon: Users },
  { name: "Skills", icon: BookOpen },
  { name: "Groups", icon: Layers },
  { name: "Sessions", icon: GraduationCap },
  { name: "Analytics", icon: BarChart3 },
  { name: "Settings", icon: Settings },
];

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

const getAdminNotificationTargetTab = (type) => {
  if (!type) return null;
  if (type.startsWith("SESSION_")) return "Sessions";
  if (type.startsWith("GROUP_")) return "Groups";
  if (type === "VERIFICATION_REVIEWED") return "Verifications";
  return null;
};

const AdminDashboard = () => {
  const { user, logout, updateUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("Overview");
  const [snapshot, setSnapshot] = useState(null);
  const [snapshotLoading, setSnapshotLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const [connections, setConnections] = useState([]);
  const [connectionsLoading, setConnectionsLoading] = useState(true);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSnapshot() {
      setSnapshotLoading(true);
      try {
        const data = await fetchPlatformSnapshot();
        if (active) setSnapshot(data);
      } finally {
        if (active) setSnapshotLoading(false);
      }
    }

    loadSnapshot();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  useEffect(() => {
    let active = true;

    async function loadInitialSideData() {
      try {
        const [connRes, notifRes, unreadRes] = await Promise.allSettled([
          getConnectedUsers(),
          getMyNotifications({ page: 1, limit: 20 }),
          getUnreadNotificationCount(),
        ]);

        if (!active) return;

        if (connRes.status === "fulfilled") {
          setConnections(connRes.value?.data || []);
        }
        if (notifRes.status === "fulfilled") {
          setNotifications(notifRes.value?.notifications || []);
        }
        if (unreadRes.status === "fulfilled") {
          setUnreadCount(unreadRes.value ?? 0);
        }
      } finally {
        if (active) setConnectionsLoading(false);
      }
    }

    loadInitialSideData();
    return () => {
      active = false;
    };
  }, []);

  const refreshSnapshot = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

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

    const targetTab = getAdminNotificationTargetTab(notification.type);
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

  const handleVerificationReviewed = (verificationId) => {
    setSnapshot((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pendingVerifications: (prev.pendingVerifications || []).filter(
          (item) => item.verificationId !== verificationId
        ),
      };
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const firstName = user?.name?.split(" ")[0] || "Admin";
  const pendingVerifications = snapshot?.pendingVerifications || [];
  const totalAccounts = snapshot?.dbHealth?.totalUsers;
  const activeStudents = snapshot?.usersData?.pagination?.total;
  const totalSkills = snapshot?.skillsData?.total;
  const groupsCount = snapshot?.groups?.length ?? 0;

  const stats = [
    {
      title: "TOTAL ACCOUNTS",
      value: snapshotLoading && !snapshot ? "—" : totalAccounts ?? "—",
      description:
        activeStudents != null
          ? `${activeStudents} active student profiles`
          : "Registered in PostgreSQL",
      icon: Users,
      tab: "Users",
    },
    {
      title: "SKILLS LISTED",
      value: snapshotLoading && !snapshot ? "—" : totalSkills ?? "—",
      description: `${groupsCount} active study group${groupsCount === 1 ? "" : "s"}`,
      icon: BookOpen,
      tab: "Skills",
    },
    {
      title: "PENDING REVIEWS",
      value: snapshotLoading && !snapshot ? "—" : pendingVerifications.length,
      description:
        pendingVerifications.length === 0
          ? "Verification queue clear"
          : "Awaiting admin approval",
      icon: FileCheck2,
      tab: "Verifications",
    },
    {
      title: "SYSTEM HEALTH",
      value:
        snapshotLoading && !snapshot
          ? "—"
          : snapshot?.dbHealth?.success
          ? "Healthy"
          : "Check",
      description: snapshot?.aiStatus?.configured
        ? `AI: ${snapshot.aiStatus.provider}`
        : "Database & API online",
      icon: Activity,
      tab: "Settings",
    },
  ];

  const renderOverview = () => (
    <>
      <section className="dash-hero admin-hero">
        <div className="dash-hero-copy">
          <div className="eyebrow dash-eyebrow">
            <ShieldCheck size={14} />
            PLATFORM CONTROL CENTER
          </div>

          <h1>
            Welcome back,{" "}
            <span className="hero-highlight">{firstName}</span>
            <span className="orange-dot">.</span>
          </h1>

          <p>
            Oversee your SkillSwap community, review skill verifications, and
            monitor real-time platform activity.
          </p>

          <div className="admin-hero-badges">
            <span className="admin-role-label">
              <ShieldCheck size={14} />
              Administrator access
            </span>

            <button
              type="button"
              className="admin-refresh-btn"
              onClick={refreshSnapshot}
              disabled={snapshotLoading}
            >
              <RefreshCw
                size={14}
                className={snapshotLoading ? "admin-spin" : ""}
              />
              Refresh metrics
            </button>
          </div>
        </div>

        <div className="admin-hero-symbol">
          <div className="admin-hero-symbol-inner">
            <ShieldCheck size={42} />
          </div>
          <Sparkles className="admin-hero-sparkle" size={20} />
        </div>
      </section>

      <section className="admin-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <button
              type="button"
              className="dash-stat-card admin-stat-card admin-stat-clickable"
              key={stat.title}
              onClick={() => setActiveTab(stat.tab)}
            >
              <div className="admin-stat-heading">
                <span className="dash-stat-label">{stat.title}</span>
                <div className="admin-stat-icon">
                  <Icon size={19} />
                </div>
              </div>

              <strong>{stat.value}</strong>
              <small>{stat.description}</small>
            </button>
          );
        })}
      </section>

      <section className="admin-content-grid">
        <article className="dash-card admin-activity-card">
          <div className="dash-card-head">
            <div>
              <h3>Verification Queue Snapshot</h3>
              <p className="dash-card-sub">
                Recent student skill verification requests awaiting your review.
              </p>
            </div>
            <button
              type="button"
              className="dash-link-btn"
              onClick={() => setActiveTab("Verifications")}
            >
              Open queue <ArrowUpRight size={15} />
            </button>
          </div>

          {snapshotLoading && !snapshot ? (
            <div className="admin-empty-state">
              <Loader2 size={24} className="admin-spin" />
              <p>Loading platform activity...</p>
            </div>
          ) : pendingVerifications.length === 0 ? (
            <div className="admin-empty-state">
              <div className="admin-empty-icon">
                <CheckCircle2 size={30} />
              </div>
              <h4>Verification queue is clear</h4>
              <p>
                No pending skill verification submissions right now. Explore live
                analytics or inspect active student profiles anytime.
              </p>
            </div>
          ) : (
            <div className="admin-overview-verif-list">
              {pendingVerifications.slice(0, 3).map((item) => (
                <div
                  className="admin-overview-verif-row"
                  key={item.verificationId}
                >
                  <div className="admin-overview-verif-info">
                    <span className="dash-avatar dash-avatar-sm dash-avatar-fallback">
                      {item.user?.name?.charAt(0)?.toUpperCase() || "S"}
                    </span>
                    <div>
                      <strong>{item.skill?.name || "Skill"}</strong>
                      <span>
                        {item.user?.name || "Student"} ·{" "}
                        {item.evidenceType?.replaceAll("_", " ").toLowerCase()}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="admin-mini-review-btn"
                    onClick={() => setActiveTab("Verifications")}
                  >
                    Review
                  </button>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="dash-card admin-quick-card">
          <div className="dash-card-head">
            <div>
              <h3>Quick Actions</h3>
              <p className="dash-card-sub">
                Jump directly into platform management tools.
              </p>
            </div>
            <span className="admin-panel-icon">
              <Sparkles size={19} />
            </span>
          </div>

          <div className="admin-quick-actions">
            {[
              {
                name: `Review Verifications (${pendingVerifications.length})`,
                tab: "Verifications",
                icon: FileCheck2,
              },
              { name: "Manage Users", tab: "Users", icon: Users },
              { name: "Review Skills", tab: "Skills", icon: BookOpen },
              { name: "Study Groups", tab: "Groups", icon: Layers },
              { name: "View Analytics", tab: "Analytics", icon: BarChart3 },
              { name: "System & Profile", tab: "Settings", icon: Settings },
            ].map((action) => {
              const Icon = action.icon;

              return (
                <button
                  type="button"
                  className="admin-action"
                  key={action.name}
                  onClick={() => setActiveTab(action.tab)}
                >
                  <span className="admin-action-label">
                    <Icon size={17} />
                    {action.name}
                  </span>
                  <ArrowUpRight size={16} />
                </button>
              );
            })}
          </div>
        </article>
      </section>
    </>
  );

  return (
    <main className={isDark ? "app dark dash-page" : "app dash-page"}>
      <Atmosphere />

      <header className="dash-navbar admin-navbar">
        <Link
          to="/"
          className="brand login-brand"
          aria-label="SkillSwap home"
        >
          <span className="brand-icon">S</span>
          Skill<span>Swap</span>
          <span className="brand-dot">.</span>
        </Link>

        <nav className="dash-nav-tabs admin-nav-tabs">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const showBadge =
              item.name === "Verifications" && pendingVerifications.length > 0;

            return (
              <button
                type="button"
                key={item.name}
                className={
                  activeTab === item.name ? "dash-tab active" : "dash-tab"
                }
                onClick={() => setActiveTab(item.name)}
              >
                <Icon size={15} />
                <span>{item.name}</span>
                {showBadge && (
                  <span className="admin-tab-badge">
                    {pendingVerifications.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="dash-nav-actions admin-nav-actions">
          <button
            type="button"
            className="theme-button"
            onClick={toggleTheme}
            aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
            title={`Switch to ${isDark ? "light" : "dark"} mode`}
          >
            {isDark ? "☀" : "☾"}
          </button>

          <button
            type="button"
            className="dash-notification-btn"
            onClick={() => {
              const next = !notificationsOpen;
              setNotificationsOpen(next);
              if (next) loadNotifications();
            }}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="dash-notification-count">{unreadCount}</span>
            )}
          </button>

          {notificationsOpen && (
            <div className="dash-notification-panel">
              <div className="dash-notification-header">
                <div>
                  <h3>Notifications</h3>
                  <span>
                    {unreadCount > 0
                      ? `${unreadCount} unread notification${
                          unreadCount === 1 ? "" : "s"
                        }`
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
                    <p>Platform and community updates will appear here.</p>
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
                        {notification.type?.startsWith("SESSION_") ? (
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
                        <small>
                          {formatNotificationTime(notification.createdAt)}
                        </small>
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
            className="admin-user-chip"
            onClick={() => setActiveTab("Settings")}
            title="Admin settings & profile"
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
            <ShieldCheck size={14} />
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

      <nav className="dash-mobile-tabs admin-mobile-tabs">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const showBadge =
            item.name === "Verifications" && pendingVerifications.length > 0;

          return (
            <button
              type="button"
              key={item.name}
              className={
                activeTab === item.name ? "dash-tab active" : "dash-tab"
              }
              onClick={() => setActiveTab(item.name)}
            >
              <Icon size={15} />
              <span>{item.name}</span>
              {showBadge && (
                <span className="admin-tab-badge">
                  {pendingVerifications.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <section className="dash-container admin-container">
        {activeTab === "Overview" && renderOverview()}

        {activeTab === "Verifications" && (
          <AdminVerificationsTab
            verifications={pendingVerifications}
            loading={snapshotLoading && !snapshot}
            error={snapshot?.verificationsError || ""}
            onRefresh={refreshSnapshot}
            onVerificationReviewed={handleVerificationReviewed}
          />
        )}

        {activeTab === "Users" && <AdminUsersTab />}

        {activeTab === "Skills" && <AdminSkillsTab />}

        {activeTab === "Groups" && <AdminGroupsTab />}

        {activeTab === "Sessions" && (
          <SessionsTab
            currentUser={user}
            connections={connections}
            loading={connectionsLoading}
          />
        )}

        {activeTab === "Analytics" && (
          <AdminAnalyticsTab
            snapshot={snapshot}
            loading={snapshotLoading}
            onRefresh={refreshSnapshot}
          />
        )}

        {activeTab === "Settings" && (
          <AdminSettingsTab
            user={user}
            onProfileUpdated={(updated) => {
              setAvatarFailed(false);
              updateUser(updated);
            }}
            dbHealth={snapshot?.dbHealth}
            aiStatus={snapshot?.aiStatus}
            healthLoading={snapshotLoading}
            onRefreshHealth={refreshSnapshot}
          />
        )}
      </section>
    </main>
  );
};

export default AdminDashboard;
