import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  createStudyGroup,
  discoverStudyGroups,
} from "../../services/adminService";

const GROUP_CATEGORIES = [
  "Technology",
  "Design",
  "Data & Analytics",
  "Creative Skills",
  "Communication",
  "Business",
];

const AdminGroupsTab = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "",
    description: "",
  });
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdBanner, setCreatedBanner] = useState("");

  useEffect(() => {
    let active = true;

    async function loadGroups() {
      try {
        setLoading(true);
        setError("");
        const data = await discoverStudyGroups({ search, category });
        if (active) setGroups(data);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || "Unable to load study groups."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadGroups();
    return () => {
      active = false;
    };
  }, [search, category, refreshTick]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");
    setCreatedBanner("");

    if (form.name.trim().length < 3) {
      setFormError("Group name must be at least 3 characters.");
      return;
    }

    if (form.description.trim().length < 10) {
      setFormError("Description must be at least 10 characters.");
      return;
    }

    setCreating(true);
    try {
      await createStudyGroup(form);
      setForm({ name: "", category: "", description: "" });
      setShowCreateModal(false);
      setCreatedBanner("Study group created and published to the community.");
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Unable to create study group."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="admin-tab-section">
      <div className="admin-section-heading">
        <div>
          <span className="dash-stat-label">COMMUNITY CIRCLES</span>
          <h2>Study Groups</h2>
          <p>
            Monitor active peer study groups across the platform or launch an
            official cohort.
          </p>
        </div>

        <div className="admin-heading-actions">
          <div className="admin-skills-total">
            <Users size={19} />
            <div>
              <strong>{loading ? "—" : groups.length}</strong>
              <span>Active groups</span>
            </div>
          </div>

          <button
            type="button"
            className="primary-button admin-create-group-btn"
            onClick={() => {
              setFormError("");
              setShowCreateModal(true);
            }}
          >
            <Plus size={16} />
            Create Group
          </button>
        </div>
      </div>

      <div className="dash-card admin-filter-panel">
        <div className="admin-skills-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search study groups by name or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="admin-clear-input"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="admin-filter-row">
          <label>
            <span>Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {GROUP_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          {(search || category) && (
            <button
              type="button"
              className="admin-skills-reset"
              onClick={() => {
                setSearch("");
                setCategory("");
              }}
            >
              <RefreshCw size={14} />
              Reset
            </button>
          )}
        </div>
      </div>

      {createdBanner && (
        <div className="dash-success-banner" role="status">
          <CheckCircle2 size={17} />
          <span>{createdBanner}</span>
        </div>
      )}

      {loading ? (
        <div className="dash-card admin-skills-message">
          <Loader2 size={26} className="admin-spin" />
          <p>Loading active study groups...</p>
        </div>
      ) : error ? (
        <div className="dash-card admin-skills-message admin-skills-error">
          <AlertCircle size={27} />
          <h3>Unable to load groups</h3>
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
          >
            Try again
          </button>
        </div>
      ) : groups.length === 0 ? (
        <div className="dash-card admin-skills-message">
          <div className="admin-skills-empty-icon">
            <Users size={27} />
          </div>
          <h3>No study groups found</h3>
          <p>
            No active groups match your current filters, or none have been
            created yet.
          </p>
        </div>
      ) : (
        <div className="admin-groups-grid">
          {groups.map((group) => (
            <article className="dash-card admin-group-card" key={group.groupId}>
              <div className="admin-group-top">
                <span className="dash-tag">
                  {group.category || "General"}
                </span>
                <span className="admin-group-members">
                  <Users size={13} />
                  {group._count?.members ?? 1} member
                  {(group._count?.members ?? 1) === 1 ? "" : "s"}
                </span>
              </div>

              <h3>{group.name}</h3>
              <p>{group.description}</p>

              <div className="admin-group-footer">
                <span>
                  Created by <strong>{group.creator?.name || "Member"}</strong>
                </span>
                {group.createdAt && (
                  <small>
                    {new Date(group.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </small>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div
          className="dash-modal-backdrop"
          onClick={() => {
            if (!creating) setShowCreateModal(false);
          }}
        >
          <form
            className="dash-modal admin-group-modal"
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dash-modal-close"
              onClick={() => setShowCreateModal(false)}
              disabled={creating}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>

            <div className="section-kicker">NEW COMMUNITY GROUP</div>
            <h3>Create a Study Group</h3>

            {formError && (
              <div className="login-alert" role="alert">
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <div className="dash-form">
              <div className="login-field">
                <label htmlFor="admin-group-name">Group name</label>
                <div className="login-input-wrap">
                  <input
                    id="admin-group-name"
                    type="text"
                    minLength={3}
                    maxLength={100}
                    placeholder="e.g. Full-Stack Builders Circle"
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    disabled={creating}
                  />
                </div>
              </div>

              <div className="login-field">
                <label htmlFor="admin-group-category">
                  Category <span className="register-optional">(Optional)</span>
                </label>
                <div className="login-input-wrap">
                  <select
                    id="admin-group-category"
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    disabled={creating}
                  >
                    <option value="">General</option>
                    {GROUP_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="login-field">
                <label htmlFor="admin-group-desc">Description</label>
                <textarea
                  id="admin-group-desc"
                  className="dash-textarea"
                  rows={3}
                  minLength={10}
                  maxLength={1000}
                  placeholder="Describe what members will practice and learn together..."
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  disabled={creating}
                />
              </div>

              <button
                type="submit"
                className="primary-button dash-add-btn"
                disabled={creating}
              >
                {creating ? (
                  <>
                    <Loader2 size={16} className="admin-spin" />
                    Creating group...
                  </>
                ) : (
                  <>
                    <Plus size={16} />
                    Create Study Group
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default AdminGroupsTab;
