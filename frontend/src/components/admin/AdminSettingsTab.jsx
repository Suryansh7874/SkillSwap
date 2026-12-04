import {
  CheckCircle2,
  Cpu,
  Database,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import ProfileTab from "../dashboard/ProfileTab";

const AdminSettingsTab = ({
  user,
  onProfileUpdated,
  dbHealth,
  aiStatus,
  healthLoading,
  onRefreshHealth,
}) => {
  return (
    <section className="admin-tab-section">
      <div className="admin-section-heading">
        <div>
          <span className="dash-stat-label">ADMIN CONFIGURATION</span>
          <h2>Settings &amp; System Health</h2>
          <p>
            Manage your administrator profile and inspect live backend &amp; AI
            provider diagnostics.
          </p>
        </div>

        <button
          type="button"
          className="admin-refresh-btn"
          onClick={onRefreshHealth}
          disabled={healthLoading}
        >
          <RefreshCw size={15} className={healthLoading ? "admin-spin" : ""} />
          Run Health Check
        </button>
      </div>

      {/* SYSTEM DIAGNOSTICS */}
      <div className="admin-health-grid">
        <article className="dash-card admin-health-card">
          <div className="admin-health-head">
            <div className="admin-stat-icon">
              <Database size={19} />
            </div>
            <span
              className={`admin-health-pill ${
                dbHealth?.success ? "ok" : "warn"
              }`}
            >
              <CheckCircle2 size={13} />
              {dbHealth?.success ? "Connected" : "Unavailable"}
            </span>
          </div>
          <h3>PostgreSQL Database</h3>
          <p>{dbHealth?.message || "Checking connection status..."}</p>
          <div className="admin-health-meta">
            <span>Total Users</span>
            <strong>{dbHealth?.totalUsers ?? "—"}</strong>
          </div>
        </article>

        <article className="dash-card admin-health-card">
          <div className="admin-health-head">
            <div className="admin-stat-icon">
              <Cpu size={19} />
            </div>
            <span
              className={`admin-health-pill ${
                aiStatus?.configured ? "ok" : "warn"
              }`}
            >
              <CheckCircle2 size={13} />
              {aiStatus?.configured ? "Configured" : "Fallback Mode"}
            </span>
          </div>
          <h3>AI Coach Engine</h3>
          <p>
            Provider:{" "}
            <strong>{aiStatus?.provider || "Deterministic Fallback"}</strong>
          </p>
          <div className="admin-health-meta">
            <span>Model</span>
            <strong>{aiStatus?.model || "Local heuristics"}</strong>
          </div>
        </article>

        <article className="dash-card admin-health-card">
          <div className="admin-health-head">
            <div className="admin-stat-icon">
              <ShieldCheck size={19} />
            </div>
            <span className="admin-health-pill ok">
              <CheckCircle2 size={13} />
              {user?.accountStatus || "ACTIVE"}
            </span>
          </div>
          <h3>Admin Account</h3>
          <p>{user?.email || "Authenticated session"}</p>
          <div className="admin-health-meta">
            <span>Role</span>
            <strong>{user?.role || "ADMIN"}</strong>
          </div>
        </article>
      </div>

      {/* ADMIN PROFILE EDITOR */}
      <div className="admin-settings-profile">
        <ProfileTab
          key={user?.userId || "admin-profile"}
          user={user}
          onProfileUpdated={onProfileUpdated}
        />
      </div>
    </section>
  );
};

export default AdminSettingsTab;
