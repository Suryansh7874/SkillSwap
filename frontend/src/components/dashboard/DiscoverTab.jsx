
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
  UserPlus,
  CheckCircle2,
  Sparkles,
  Star,
} from "lucide-react";

import { discoverSkills } from "../../services/skillService";
import { getSmartMatches } from "../../services/aiService";
import { sendConnectionRequest } from "../../services/connectionService";

const CATEGORIES = [
  "Technology",
  "Design",
  "Data & Analytics",
  "Creative Skills",
  "Communication",
  "Business",
];

const PeerAvatar = ({ name, profilePicture }) => {
  const [imageError, setImageError] = useState(false);

  const initial = name?.trim()?.charAt(0)?.toUpperCase() || "S";

  return (
    <div className="dash-avatar dash-avatar-fallback">
      {profilePicture && !imageError ? (
        <img
          src={profilePicture}
          alt={`${name || "Student"}'s profile`}
          onError={() => setImageError(true)}
        />
      ) : (
        initial
      )}
    </div>
  );
};
const groupSkillsByStudent = (entries) => {
  const grouped = new Map();

  entries.forEach((entry) => {
    const userId = entry.user?.userId;

    if (!userId) return;

    if (!grouped.has(userId)) {
      grouped.set(userId, {
        user: entry.user,
        skills: [],
      });
    }

    grouped.get(userId).skills.push(entry);
  });

  return Array.from(grouped.values());
};

const DiscoverTab = ({
  onInspectPeer,
  connections = [],
  incomingRequests = [],
  outgoingRequests = [],
  onConnectionsChanged,
}) => {
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [skillType, setSkillType] = useState("");
  const [category, setCategory] = useState("");
  const [proficiency, setProficiency] = useState("");
  const [page, setPage] = useState(1);

  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [justSentIds, setJustSentIds] = useState({});
  const [connectionErrors, setConnectionErrors] = useState({});
  const [sendingRequests, setSendingRequests] = useState({});

  const connectedIds = useMemo(
    () => new Set(connections.map((c) => c.user?.userId).filter(Boolean)),
    [connections]
  );
  const outgoingIds = useMemo(
    () => new Set(outgoingRequests.map((r) => r.receiver?.userId).filter(Boolean)),
    [outgoingRequests]
  );
  const incomingIds = useMemo(
    () => new Set(incomingRequests.map((r) => r.sender?.userId).filter(Boolean)),
    [incomingRequests]
  );

  const getPeerConnectionState = (peerId, fallbackStatus) => {
    if (connectedIds.has(peerId) || fallbackStatus === "CONNECTED") {
      return "CONNECTED";
    }
    if (
      justSentIds[peerId] ||
      outgoingIds.has(peerId) ||
      fallbackStatus === "PENDING_SENT"
    ) {
      return "PENDING_SENT";
    }
    if (incomingIds.has(peerId) || fallbackStatus === "PENDING_RECEIVED") {
      return "PENDING_RECEIVED";
    }
    return "NONE";
  };

  const [smartMode, setSmartMode] = useState(false);
  const [smartMatches, setSmartMatches] = useState([]);
  const [smartLoading, setSmartLoading] = useState(false);
  const [smartError, setSmartError] = useState("");

  const groupedResults = groupSkillsByStudent(results);
  useEffect(() => {
    let cancelled = false;

    async function loadDiscover() {
      setLoading(true);
      setError("");

      try {
        const data = await discoverSkills({
          search: searchQuery,
          category,
          skillType,
          proficiency,
          page,
          limit: 9,
        });

        if (!cancelled) {
          setResults(data.skills || []);
          setMeta({
            total: data.total || 0,
            totalPages: Math.max(data.totalPages || 1, 1),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Unable to load community skills right now."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDiscover();

    return () => {
      cancelled = true;
    };
  }, [searchQuery, category, skillType, proficiency, page]);

  useEffect(() => {
    if (!smartMode) return;
    let cancelled = false;
    setSmartLoading(true);
    setSmartError("");

    getSmartMatches({ type: "ALL" })
      .then((res) => {
        if (!cancelled) {
          setSmartMatches(res.data || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSmartError(
            err.response?.data?.message ||
              "Unable to load AI smart matches right now."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setSmartLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [smartMode]);

  const handleConnect = async (receiverId) => {
    if (!receiverId || sendingRequests[receiverId]) return;

    if (getPeerConnectionState(receiverId) !== "NONE") return;

    setSendingRequests((prev) => ({
      ...prev,
      [receiverId]: true,
    }));

    setConnectionErrors((prev) => ({
      ...prev,
      [receiverId]: "",
    }));

    try {
      await sendConnectionRequest(receiverId);
      setJustSentIds((prev) => ({
        ...prev,
        [receiverId]: true,
      }));
      if (onConnectionsChanged) {
        onConnectionsChanged();
      }
    } catch (err) {
      setConnectionErrors((prev) => ({
        ...prev,
        [receiverId]:
          err.response?.data?.message ||
          "Unable to send request. Please try again.",
      }));
    } finally {
      setSendingRequests((prev) => ({
        ...prev,
        [receiverId]: false,
      }));
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setSkillType("");
    setCategory("");
    setProficiency("");
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    searchQuery || skillType || category || proficiency
  );

  return (
    <div className="dash-discover">
      <div className="dash-card dash-filter-bar">
        <form className="dash-search-form" onSubmit={handleSearchSubmit}>
          <div className="login-input-wrap dash-search-wrap">
            <Search size={17} className="login-input-icon" />

            <input
              type="text"
              placeholder="Search skills (e.g. React, UI Design, Python)..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />

            {searchInput && (
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => {
                  setSearchInput("");
                  setSearchQuery("");
                  setPage(1);
                }}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <button type="submit" className="primary-button dash-search-btn">
            Search
          </button>
        </form>

        <div className="dash-filters-row">
          <div
            className="dash-filter-chips"
            role="group"
            aria-label="Filter by role"
          >
            {[
              { value: "", label: "All skills" },
              { value: "TEACH", label: "Available Teachers" },
              { value: "LEARN", label: "Fellow Learners" },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                className={!smartMode && skillType === chip.value ? "active" : ""}
                onClick={() => {
                  setSmartMode(false);
                  setSkillType(chip.value);
                  setPage(1);
                }}
              >
                {chip.label}
              </button>
            ))}
            <button
              type="button"
              className={smartMode ? "active" : ""}
              onClick={() => setSmartMode((prev) => !prev)}
            >
              <Sparkles size={13} style={{ marginRight: 5 }} />
              AI Smart Matches
            </button>
          </div>

          <div className="dash-select-group">
            <SlidersHorizontal size={15} className="dash-filter-icon" />

            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by proficiency"
              value={proficiency}
              onChange={(e) => {
                setProficiency(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any level</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="dash-reset-btn"
                onClick={resetFilters}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {smartMode ? (
        smartLoading ? (
          <div className="dash-card dash-loading-card">
            <Loader2 size={22} className="login-spinner" />
            <span>Running AI Smart Skill Matching...</span>
          </div>
        ) : smartError ? (
          <div className="dash-card dash-empty-box">
            <p>{smartError}</p>
          </div>
        ) : smartMatches.length === 0 ? (
          <div className="dash-card dash-empty-box dash-discover-empty">
            <h3>No smart matches yet</h3>
            <p>
              Add teaching and learning skills to your profile so AI can rank
              the best peer matches for you.
            </p>
          </div>
        ) : (
          <>
            <div className="dash-discover-meta">
              <span>
                Showing <strong>{smartMatches.length}</strong> AI-ranked matches
              </span>
            </div>
            <div className="dash-discover-grid">
              {smartMatches.map((match) => {
                const peerId = match.user.userId;
                const connState = getPeerConnectionState(
                  peerId,
                  match.connectionStatus
                );
                const requestSent = connState === "PENDING_SENT";
                const isConnected = connState === "CONNECTED";
                const hasIncoming = connState === "PENDING_RECEIVED";
                const isSending = sendingRequests[peerId];

                return (
                  <article className="dash-card dash-peer-card" key={peerId}>
                    <div className="dash-peer-top">
                      <div className="dash-peer-identity">
                        <PeerAvatar
                          name={match.user?.name}
                          profilePicture={match.user?.profilePicture}
                        />
                        <div>
                          <h4>{match.user?.name || "SkillSwap Student"}</h4>
                          {(match.user?.college || match.user?.department) && (
                            <small>
                              <Building2 size={12} />
                              {[match.user.college, match.user.department]
                                .filter(Boolean)
                                .join(" · ")}
                            </small>
                          )}
                        </div>
                      </div>
                      <span className="ai-score-badge">
                        <Sparkles size={12} />
                        {match.matchScore}%
                      </span>
                    </div>

                    <div className="dash-peer-skill">
                      <h3>
                        {match.matchType === "MUTUAL"
                          ? "Mutual skill swap"
                          : "Smart match insights"}
                      </h3>
                      <div className="dash-skill-tags">
                        {match.theyCanTeachMe.map((s) => (
                          <span className="dash-tag" key={`t-${s.skillId}`}>
                            {s.skillName} · Teaches
                          </span>
                        ))}
                        {match.iCanTeachThem.map((s) => (
                          <span className="dash-tag" key={`l-${s.skillId}`}>
                            {s.skillName} · Wants
                          </span>
                        ))}
                        {match.averageRating !== null && (
                          <span className="dash-tag">
                            <Star size={11} style={{ marginRight: 3 }} />
                            {match.averageRating}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="dash-peer-bio">{match.aiSummary}</p>

                    <button
                      type="button"
                      className="secondary-button dash-peer-btn"
                      onClick={() => onInspectPeer(peerId)}
                      disabled={!peerId}
                    >
                      View student profile <span>↗</span>
                    </button>

                    <button
                      type="button"
                      className={`primary-button dash-peer-btn ${
                        requestSent || isConnected || hasIncoming
                          ? "connection-request-sent"
                          : ""
                      }`}
                      onClick={() => handleConnect(peerId)}
                      disabled={
                        !peerId ||
                        requestSent ||
                        isConnected ||
                        hasIncoming ||
                        isSending
                      }
                    >
                      {isSending ? (
                        <>
                          <Loader2 size={15} className="login-spinner" />
                          Sending...
                        </>
                      ) : isConnected ? (
                        <>
                          <CheckCircle2 size={15} />
                          Connected
                        </>
                      ) : requestSent ? (
                        <>
                          <CheckCircle2 size={15} />
                          Request Sent
                        </>
                      ) : hasIncoming ? (
                        <>
                          <CheckCircle2 size={15} />
                          Requested You
                        </>
                      ) : (
                        <>
                          <UserPlus size={15} />
                          Connect
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        )
      ) : loading ? (
        <div className="dash-card dash-loading-card">
          <Loader2 size={22} className="login-spinner" />
          <span>Exploring the SkillSwap community...</span>
        </div>
      ) : error ? (
        <div className="dash-card dash-empty-box">
          <p>{error}</p>
        </div>
      ) : results.length === 0 ? (
        <div className="dash-card dash-empty-box dash-discover-empty">
          <h3>No matching skills found</h3>
          <p>
            Try adjusting your search or filters to discover other learners
            in the community.
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              className="secondary-button"
              onClick={resetFilters}
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="dash-discover-meta">
            <span>
             Showing <strong>{groupedResults.length}</strong> students
            </span>
          </div>

          <div className="dash-discover-grid">
            {groupedResults.map((peer) => {
  const peerId = peer.user.userId;
  const connState = getPeerConnectionState(peerId);
  const requestSent = connState === "PENDING_SENT";
  const isConnected = connState === "CONNECTED";
  const hasIncoming = connState === "PENDING_RECEIVED";
  const isSending = sendingRequests[peerId];

              return (
                <article
                  className="dash-card dash-peer-card"
                 key={peerId}
                >
                  <div className="dash-peer-top">
                    <div className="dash-peer-identity">
                      <PeerAvatar
  name={peer.user?.name}
  profilePicture={peer.user?.profilePicture}
/>

                      <div>
                        <h4>{peer.user?.name || "SkillSwap Student"}</h4>

                        {(peer.user?.college || peer.user?.department) && (
  <small>
    <Building2 size={12} />
    {[peer.user.college, peer.user.department]
      .filter(Boolean)
      .join(" · ")}
  </small>
)}
                      </div>
                    </div>

                    
                  </div>

                  <div className="dash-peer-skill">
  <h3>Skills offered by this student</h3>

  <div className="dash-skill-tags">
    {peer.skills.map((skill) => (
      <span
        className="dash-tag"
        key={skill.userSkillId}
      >
        {skill.skill?.name}
        {" · "}
        {skill.skillType === "TEACH" ? "Teaches" : "Learning"}
      </span>
    ))}
  </div>
</div>          {peer.user?.bio && (
  <p className="dash-peer-bio">{peer.user.bio}</p>
)}

                  <button
                    type="button"
                    className="secondary-button dash-peer-btn"
                    onClick={() => onInspectPeer(peerId)}
                    disabled={!peerId}
                  >
                    View student profile <span>↗</span>
                  </button>

                  <button
                    type="button"
                    className={`primary-button dash-peer-btn ${
                      requestSent || isConnected || hasIncoming
                        ? "connection-request-sent"
                        : ""
                    }`}
                    onClick={() => handleConnect(peerId)}
                    disabled={
                      !peerId ||
                      requestSent ||
                      isConnected ||
                      hasIncoming ||
                      isSending
                    }
                  >
                    {isSending ? (
                      <>
                        <Loader2 size={15} className="login-spinner" />
                        Sending...
                      </>
                    ) : isConnected ? (
                      <>
                        <CheckCircle2 size={15} />
                        Connected
                      </>
                    ) : requestSent ? (
                      <>
                        <CheckCircle2 size={15} />
                        Request Sent
                      </>
                    ) : hasIncoming ? (
                      <>
                        <CheckCircle2 size={15} />
                        Requested You
                      </>
                    ) : (
                      <>
                        <UserPlus size={15} />
                        Connect
                      </>
                    )}
                  </button>

                  {connectionErrors[peerId] && (
                    <p className="dash-connection-error" role="alert">
                      {connectionErrors[peerId]}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          {meta.totalPages > 1 && (
            <div className="dash-pagination">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ArrowLeft size={15} /> Previous
              </button>

              <span>
                Page <strong>{page}</strong> of{" "}
                <strong>{meta.totalPages}</strong>
              </span>

              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setPage((p) => Math.min(meta.totalPages, p + 1))
                }
                disabled={page >= meta.totalPages}
              >
                Next <ArrowRight size={15} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DiscoverTab;
