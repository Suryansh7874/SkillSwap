
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Compass,
  LogOut,
  Archive,
  Check,
  X,
  Clock,
  RefreshCw,
  Loader2,
  BookOpen,
} from "lucide-react";

import {
  discoverGroups,
  getMyGroups,
  createGroup,
  requestToJoinGroup,
  getGroupRequests,
  reviewMembership,
  leaveGroup,
  archiveGroup,
} from "../../services/groupService";

const LearningGroupsTab = () => {
  const [activeView, setActiveView] = useState("discover");
  const [groups, setGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [requests, setRequests] = useState({});
  const [pendingJoinIds, setPendingJoinIds] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "",
  });

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadGroups = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [discovered, joined] = await Promise.all([
        discoverGroups({
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(category ? { category } : {}),
        }),
        getMyGroups(),
      ]);

      setGroups(discovered);
      setMyGroups(joined);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load learning groups. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    clearMessages();

    if (formData.name.trim().length < 3) {
      setError("Group name must contain at least 3 characters.");
      return;
    }

    if (formData.description.trim().length < 10) {
      setError("Description must contain at least 10 characters.");
      return;
    }

    setCreating(true);

    try {
      await createGroup({
        name: formData.name.trim(),
        description: formData.description.trim(),
        ...(formData.category.trim()
          ? { category: formData.category.trim() }
          : {}),
      });

      setFormData({ name: "", description: "", category: "" });
      setShowCreateForm(false);
      setSuccess("Your learning group has been created!");

      await loadGroups();
      setActiveView("my-groups");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create the group."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleJoinGroup = async (groupId) => {
    clearMessages();
    setActionId(groupId);

    try {
      await requestToJoinGroup(groupId);

      setPendingJoinIds((previous) => [...new Set([...previous, groupId])]);
      setSuccess("Your join request has been submitted.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to request group membership."
      );
    } finally {
      setActionId("");
    }
  };

  const handleLeaveGroup = async (groupId) => {
    if (!window.confirm("Are you sure you want to leave this group?")) {
      return;
    }

    clearMessages();
    setActionId(groupId);

    try {
      await leaveGroup(groupId);
      setSuccess("You have left the group.");
      await loadGroups();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to leave this group."
      );
    } finally {
      setActionId("");
    }
  };

  const handleArchiveGroup = async (groupId) => {
    if (!window.confirm("Archive this learning group?")) {
      return;
    }

    clearMessages();
    setActionId(groupId);

    try {
      await archiveGroup(groupId);
      setSuccess("Learning group archived successfully.");
      await loadGroups();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to archive this group."
      );
    } finally {
      setActionId("");
    }
  };

  const loadRequests = async (groupId) => {
    clearMessages();
    setActionId(groupId);

    try {
      const data = await getGroupRequests(groupId);

      setRequests((previous) => ({
        ...previous,
        [groupId]: data,
      }));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load membership requests."
      );
    } finally {
      setActionId("");
    }
  };

  const handleReviewRequest = async (membershipId, groupId, status) => {
    clearMessages();
    setActionId(membershipId);

    try {
      await reviewMembership(membershipId, status);

      setSuccess(
        status === "ACCEPTED"
          ? "Member request approved."
          : "Member request rejected."
      );

      await loadRequests(groupId);
      await loadGroups();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to review this membership request."
      );
    } finally {
      setActionId("");
    }
  };

  const getGroupFromMembership = (membership) => membership.group || {};

  const getGroupId = (group) => group.groupId;

  const getMemberCount = (group) =>
    group._count?.members ?? group.members?.length ?? 0;

  const renderGroupCard = (group, isJoined = false) => {
    const groupId = getGroupId(group);
    const isCreator = group.members?.some(
      (member) =>
        member.userId === group.creatorId &&
        member.role === "ADMIN"
    );

    const isPending = pendingJoinIds.includes(groupId);
    const groupRequests = requests[groupId] || [];

    return (
      <article className="dash-card lg-group-card" key={groupId}>
        <div className="lg-group-card-top">
          <div className="lg-group-icon">
            <Users size={22} />
          </div>

          {group.category && (
            <span className="lg-category-tag">
              {group.category}
            </span>
          )}
        </div>

        <div className="lg-group-info">
          <h3>{group.name}</h3>
          <p>{group.description}</p>
        </div>

        <div className="lg-group-meta">
          <span>
            <Users size={14} />
            {getMemberCount(group)} members
          </span>

          <span>
            <BookOpen size={14} />
            {group.status || "ACTIVE"}
          </span>
        </div>

        {group.creator?.name && (
          <p className="lg-group-creator">
            Created by <strong>{group.creator.name}</strong>
          </p>
        )}

        {!isJoined ? (
          <button
            className="lg-primary-btn"
            onClick={() => handleJoinGroup(groupId)}
            disabled={isPending || actionId === groupId}
          >
            {actionId === groupId ? (
              <Loader2 size={15} className="lg-spinner" />
            ) : isPending ? (
              <><Clock size={15} /> Request submitted</>
            ) : (
              <><Plus size={15} /> Request to join</>
            )}
          </button>
        ) : (
          <div className="lg-member-actions">
            {group.creatorId === group.currentUserId ? (
              <>
                <button
                  className="lg-secondary-btn"
                  onClick={() => loadRequests(groupId)}
                  disabled={actionId === groupId}
                >
                  <Users size={15} /> View requests
                </button>

                <button
                  className="lg-danger-btn"
                  onClick={() => handleArchiveGroup(groupId)}
                  disabled={actionId === groupId}
                >
                  <Archive size={15} /> Archive
                </button>
              </>
            ) : (
              <button
                className="lg-danger-btn"
                onClick={() => handleLeaveGroup(groupId)}
                disabled={actionId === groupId}
              >
                <LogOut size={15} /> Leave group
              </button>
            )}
          </div>
        )}

        {isJoined && requests[groupId] && (
          <div className="lg-requests-panel">
            <h4>Pending membership requests</h4>

            {groupRequests.length === 0 ? (
              <p className="lg-muted">No pending requests.</p>
            ) : (
              groupRequests.map((request) => (
                <div
                  className="lg-request-row"
                  key={request.membershipId}
                >
                  <div>
                    <strong>{request.user?.name || "Student"}</strong>
                    <small>{request.user?.bio || "No bio available"}</small>
                  </div>

                  <div className="lg-request-actions">
                    <button
                      aria-label="Approve request"
                      onClick={() =>
                        handleReviewRequest(
                          request.membershipId,
                          groupId,
                          "ACCEPTED"
                        )
                      }
                      disabled={actionId === request.membershipId}
                    >
                      <Check size={16} />
                    </button>

                    <button
                      aria-label="Reject request"
                      onClick={() =>
                        handleReviewRequest(
                          request.membershipId,
                          groupId,
                          "REJECTED"
                        )
                      }
                      disabled={actionId === request.membershipId}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="lg-page">
      <section className="lg-heading dash-card">
        <div>
          <span className="section-kicker">LEARN TOGETHER</span>
          <h2>Learning Groups</h2>
          <p>
            Find your learning community, collaborate with peers,
            and grow your skills together.
          </p>
        </div>

        <div className="lg-heading-icon">
          <Users size={27} />
        </div>
      </section>

      <section className="lg-summary">
        <div className="dash-card lg-summary-card">
          <span className="lg-summary-icon"><Compass size={20} /></span>
          <div>
            <small>Discoverable groups</small>
            <strong>{groups.length}</strong>
          </div>
        </div>

        <div className="dash-card lg-summary-card">
          <span className="lg-summary-icon"><Users size={20} /></span>
          <div>
            <small>My groups</small>
            <strong>{myGroups.length}</strong>
          </div>
        </div>
      </section>

      {error && <div className="lg-alert error">{error}</div>}
      {success && <div className="lg-alert success">{success}</div>}

      <div className="lg-toolbar">
        <div className="lg-view-tabs">
          <button
            className={activeView === "discover" ? "active" : ""}
            onClick={() => {
              clearMessages();
              setActiveView("discover");
            }}
          >
            <Compass size={15} /> Discover
          </button>

          <button
            className={activeView === "my-groups" ? "active" : ""}
            onClick={() => {
              clearMessages();
              setActiveView("my-groups");
            }}
          >
            <Users size={15} /> My Groups
          </button>
        </div>

        <button
          className="lg-create-btn"
          onClick={() => setShowCreateForm((value) => !value)}
        >
          <Plus size={16} />
          Create Group
        </button>
      </div>

      {showCreateForm && (
        <form className="dash-card lg-create-form" onSubmit={handleCreateGroup}>
          <div className="dash-card-head">
            <div>
              <span className="section-kicker">START A COMMUNITY</span>
              <h3>Create a learning group</h3>
              <p className="dash-card-sub">
                Bring learners together around a shared skill.
              </p>
            </div>
          </div>

          <label>
            Group name
            <input
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              minLength={3}
              maxLength={100}
              placeholder="e.g. Full Stack Development"
              required
            />
          </label>

          <label>
            Description
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  description: e.target.value,
                })
              }
              minLength={10}
              maxLength={1000}
              rows={4}
              placeholder="What will members learn or work on together?"
              required
            />
          </label>

          <label>
            Category <span>(optional)</span>
            <input
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              maxLength={100}
              placeholder="e.g. Programming, Design, Mathematics"
            />
          </label>

          <div className="lg-form-actions">
            <button
              type="button"
              className="lg-secondary-btn"
              onClick={() => setShowCreateForm(false)}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="lg-primary-btn"
              disabled={creating}
            >
              {creating ? (
                <><Loader2 size={15} className="lg-spinner" /> Creating...</>
              ) : (
                <><Plus size={15} /> Create group</>
              )}
            </button>
          </div>
        </form>
      )}

      {activeView === "discover" && (
        <section className="lg-discover-section">
          <div className="lg-search-bar">
            <div className="lg-search-input">
              <Search size={17} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") loadGroups();
                }}
                placeholder="Search learning groups..."
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {[...new Set(
                groups.map((group) => group.category).filter(Boolean)
              )].map((item) => (
                <option value={item} key={item}>{item}</option>
              ))}
            </select>

            <button
              className="lg-refresh-btn"
              onClick={loadGroups}
              disabled={loading}
              aria-label="Refresh groups"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {loading ? (
            <div className="dash-card dash-loading-card">
              <Loader2 className="lg-spinner" size={22} />
              Loading learning groups...
            </div>
          ) : groups.length === 0 ? (
            <div className="dash-card lg-empty">
              <Users size={34} />
              <h3>No learning groups found</h3>
              <p>Try another search or create a new learning group.</p>
            </div>
          ) : (
            <div className="lg-groups-grid">
              {groups.map((group) =>
                renderGroupCard(
                  group,
                  myGroups.some(
                    (membership) =>
                      getGroupFromMembership(membership).groupId ===
                      group.groupId
                  )
                )
              )}
            </div>
          )}
        </section>
      )}

      {activeView === "my-groups" && (
        <section className="lg-discover-section">
          {loading ? (
            <div className="dash-card dash-loading-card">
              <Loader2 className="lg-spinner" size={22} />
              Loading your groups...
            </div>
          ) : myGroups.length === 0 ? (
            <div className="dash-card lg-empty">
              <Users size={34} />
              <h3>You haven't joined any groups yet</h3>
              <p>Explore communities and request to join one.</p>
              <button
                className="lg-primary-btn"
                onClick={() => setActiveView("discover")}
              >
                <Compass size={15} /> Explore groups
              </button>
            </div>
          ) : (
            <div className="lg-groups-grid">
              {myGroups.map((membership) => {
                const group = getGroupFromMembership(membership);

                return (
                  <div key={membership.membershipId}>
                    {renderGroupCard(
                      {
                        ...group,
                        currentUserId: membership.userId,
                      },
                      true
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default LearningGroupsTab;
