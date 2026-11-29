import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Compass,
  LayoutGrid,
  LogOut,
  Sparkles,
  UserCircle2,
} from "lucide-react";

import Atmosphere from "../components/Atmosphere";
import DiscoverTab from "../components/dashboard/DiscoverTab";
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
  { id: "profile", label: "Profile", icon: UserCircle2 },
];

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

  const handleAddSkill = async (payload) => {
    const created = await addMySkill(payload);
    setSkills((prev) => [created, ...prev]);
  };

  const handleDeleteSkill = async (userSkillId) => {
    setActionError("");
    try {
      await deleteMySkill(userSkillId);
      setSkills((prev) =>
        prev.filter((item) => item.userSkillId !== userSkillId)
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to remove skill."
      );
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const handleCloseModal = useCallback(() => {
    setSelectedPeerId(null);
  }, []);

  const firstName = user?.name?.split(" ")[0] || "Learner";
  const teachCount = skills.filter((s) => s.skillType === "TEACH").length;
  const learnCount = skills.filter((s) => s.skillType === "LEARN").length;

  return (
    <main className={isDark ? "app dark dash-page" : "app dash-page"}>
      <Atmosphere />

      {/* TOP NAVBAR */}
      <header className="dash-navbar">
        <Link to="/" className="brand login-brand" aria-label="SkillSwap home">
          <span className="brand-icon">S</span>
          Skill<span>Swap</span>
          <span className="brand-dot">.</span>
        </Link>

        <nav className="dash-nav-tabs" aria-label="Dashboard sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={
                  activeTab === tab.id ? "dash-tab active" : "dash-tab"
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
            aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
            title={`Switch to ${isDark ? "light" : "dark"} mode`}
          >
            {isDark ? "☀" : "☾"}
          </button>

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

      {/* MOBILE TABS */}
      <nav className="dash-mobile-tabs" aria-label="Dashboard mobile navigation">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={activeTab === tab.id ? "dash-tab active" : "dash-tab"}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* MAIN CONTAINER */}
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
              <span className="hero-highlight">{firstName}</span>
              <span className="orange-dot">.</span>
            </h1>
            <p>
              {user?.college || user?.department
                ? [user.college, user.department].filter(Boolean).join(" · ")
                : "Organize what you teach, track what you want to learn, and connect with peers."}
            </p>
          </div>

          <div className="dash-stats-grid">
            <div className="dash-stat-card">
              <span className="dash-stat-label">TEACHING</span>
              <strong>{teachCount}</strong>
              <small>skills shared</small>
            </div>
            <div className="dash-stat-card">
              <span className="dash-stat-label">LEARNING</span>
              <strong>{learnCount}</strong>
              <small>goals active</small>
            </div>
            <div className="dash-stat-card">
              <span className="dash-stat-label">COMMUNITY</span>
              <strong>{communityTotal}</strong>
              <small>peer listings</small>
            </div>
          </div>
        </div>

        {actionError && (
          <div className="login-alert dash-global-alert" role="alert">
            <span>{actionError}</span>
          </div>
        )}

        {/* TAB CONTENT */}
        {activeTab === "overview" && (
          <SkillOverviewTab
            skills={skills}
            skillsLoading={skillsLoading}
            quickMatches={quickMatches}
            onAddSkill={handleAddSkill}
            onDeleteSkill={handleDeleteSkill}
            onGoToDiscover={() => setActiveTab("discover")}
            onInspectPeer={setSelectedPeerId}
          />
        )}

        {activeTab === "discover" && (
          <DiscoverTab onInspectPeer={setSelectedPeerId} />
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
      </section>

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
