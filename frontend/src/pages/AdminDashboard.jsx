
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  BarChart3,
  Settings,
  LogOut,
  ShieldCheck,
  Activity,
  Sparkles,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";

import Atmosphere from "../components/Atmosphere";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import AdminSkillsTab from "../components/admin/AdminSkillsTab";
import "./Login.css";
import "./Dashboard.css";
import "./AdminDashboard.css";

const NAV_ITEMS = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Users", icon: Users },
  { name: "Skills", icon: BookOpen },
  { name: "Sessions", icon: GraduationCap },
  { name: "Analytics", icon: BarChart3 },
  { name: "Settings", icon: Settings },
];

const STATS = [
  {
    title: "TOTAL STUDENTS",
    value: "—",
    description: "Connect user data",
    icon: Users,
  },
  {
    title: "SKILLS LISTED",
    value: "—",
    description: "Connect skill data",
    icon: BookOpen,
  },
  {
    title: "LEARNING SESSIONS",
    value: "—",
    description: "Connect session data",
    icon: GraduationCap,
  },
  {
    title: "PLATFORM ACTIVITY",
    value: "—",
    description: "Connect analytics",
    icon: Activity,
  },
];

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("Overview");

  const firstName = user?.name?.split(" ")[0] || "Admin";

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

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
            Oversee your SkillSwap community, manage platform activity,
            and help students learn and grow together.
          </p>

          <span className="admin-role-label">
            <ShieldCheck size={14} />
            Administrator access
          </span>
        </div>

        <div className="admin-hero-symbol">
          <div className="admin-hero-symbol-inner">
            <ShieldCheck size={42} />
          </div>
          <Sparkles className="admin-hero-sparkle" size={20} />
        </div>
      </section>

      <section className="admin-stats-grid">
        {STATS.map((stat) => {
          const Icon = stat.icon;

          return (
            <article className="dash-stat-card admin-stat-card" key={stat.title}>
              <div className="admin-stat-heading">
                <span className="dash-stat-label">{stat.title}</span>
                <div className="admin-stat-icon">
                  <Icon size={19} />
                </div>
              </div>

              <strong>{stat.value}</strong>
              <small>{stat.description}</small>
            </article>
          );
        })}
      </section>

      <section className="admin-content-grid">
        <article className="dash-card admin-activity-card">
          <div className="dash-card-head">
            <div>
              <h3>Platform Activity</h3>
              <p className="dash-card-sub">
                A snapshot of what's happening across SkillSwap.
              </p>
            </div>
            <span className="admin-panel-icon">
              <Activity size={19} />
            </span>
          </div>

          <div className="admin-empty-state">
            <div className="admin-empty-icon">
              <BarChart3 size={30} />
            </div>
            <h4>Analytics coming soon</h4>
            <p>
              Connect platform data to see student growth, skill
              activity and learning trends here.
            </p>
          </div>
        </article>

        <article className="dash-card admin-quick-card">
          <div className="dash-card-head">
            <div>
              <h3>Quick Actions</h3>
              <p className="dash-card-sub">
                Jump into platform management.
              </p>
            </div>
            <span className="admin-panel-icon">
              <Sparkles size={19} />
            </span>
          </div>

          <div className="admin-quick-actions">
            {[
              { name: "Manage Users", tab: "Users", icon: Users },
              { name: "Review Skills", tab: "Skills", icon: BookOpen },
              {
                name: "Monitor Sessions",
                tab: "Sessions",
                icon: GraduationCap,
              },
              {
                name: "View Analytics",
                tab: "Analytics",
                icon: BarChart3,
              },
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

  const renderPlaceholder = () => {
    const activeItem = NAV_ITEMS.find(
      (item) => item.name === activeTab
    );
    const Icon = activeItem?.icon || Settings;

    return (
      <section className="dash-card admin-placeholder">
        <div className="admin-placeholder-icon">
          <Icon size={30} />
        </div>

        <span className="dash-stat-label">ADMIN WORKSPACE</span>
        <h2>{activeTab}</h2>
        <p>
          The {activeTab.toLowerCase()} management section is ready
          for its next implementation step.
        </p>

        <button
          type="button"
          className="admin-back-button"
          onClick={() => setActiveTab("Overview")}
        >
          <ArrowRight size={16} />
          Back to overview
        </button>
      </section>
    );
  };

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

            return (
              <button
                type="button"
                key={item.name}
                className={
                  activeTab === item.name
                    ? "dash-tab active"
                    : "dash-tab"
                }
                onClick={() => setActiveTab(item.name)}
              >
                <Icon size={15} />
                <span>{item.name}</span>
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

          <div className="admin-user-chip">
            <span className="dash-avatar dash-avatar-xs dash-avatar-fallback">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <span>{firstName}</span>
            <ShieldCheck size={14} />
          </div>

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

          return (
            <button
              type="button"
              key={item.name}
              className={
                activeTab === item.name
                  ? "dash-tab active"
                  : "dash-tab"
              }
              onClick={() => setActiveTab(item.name)}
            >
              <Icon size={15} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

    <section className="dash-container admin-container">
  {activeTab === "Overview" ? (
    renderOverview()
  ) : activeTab === "Skills" ? (
    <AdminSkillsTab />
  ) : (
    renderPlaceholder()
  )}
</section>
</main>
);
};

export default AdminDashboard;