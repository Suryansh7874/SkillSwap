import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { reviewVerification } from "../../services/adminService";

const EVIDENCE_LABELS = {
  GITHUB_PROJECT: "GitHub Project",
  LIVE_DEMO: "Live Demo",
  PRACTICAL_ASSESSMENT: "Practical Assessment",
  CERTIFICATE: "Certificate",
  OTHER: "Other Evidence",
};

const QUICK_NOTES = [
  "Evidence verified — strong practical demonstration.",
  "Please include a live link or clearer code walkthrough and resubmit.",
  "Submitted evidence does not sufficiently demonstrate this skill yet.",
];

const AdminVerificationsTab = ({
  verifications = [],
  loading = false,
  error = "",
  onRefresh,
  onVerificationReviewed,
}) => {
  const [search, setSearch] = useState("");
  const [evidenceFilter, setEvidenceFilter] = useState("");
  const [notesById, setNotesById] = useState({});
  const [processingId, setProcessingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const filtered = verifications.filter((item) => {
    if (evidenceFilter && item.evidenceType !== evidenceFilter) return false;
    if (!search.trim()) return true;

    const q = search.trim().toLowerCase();
    return (
      item.user?.name?.toLowerCase().includes(q) ||
      item.skill?.name?.toLowerCase().includes(q) ||
      item.skill?.category?.toLowerCase().includes(q) ||
      item.description?.toLowerCase().includes(q)
    );
  });

  const handleNoteChange = (verificationId, value) => {
    setNotesById((prev) => ({ ...prev, [verificationId]: value }));
    if (actionError) setActionError("");
  };

  const handleReview = async (item, status) => {
    setActionError("");
    setActionSuccess("");

    const note = (notesById[item.verificationId] || "").trim();
    if (note.length < 3) {
      setActionError(
        `Please enter a reviewer note (at least 3 characters) for ${item.user?.name}'s ${item.skill?.name} request.`
      );
      return;
    }

    setProcessingId(item.verificationId);
    try {
      await reviewVerification(item.verificationId, {
        status,
        reviewerNote: note,
      });

      const statusLabel =
        status === "APPROVED"
          ? "approved"
          : status === "REVISION_REQUESTED"
          ? "marked for revision"
          : "rejected";

      setActionSuccess(
        `${item.user?.name || "Student"}'s ${item.skill?.name || "skill"} verification ${statusLabel}.`
      );

      setNotesById((prev) => {
        const next = { ...prev };
        delete next[item.verificationId];
        return next;
      });

      onVerificationReviewed?.(item.verificationId);
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Unable to submit verification review."
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <section className="admin-tab-section">
      <div className="admin-section-heading">
        <div>
          <span className="dash-stat-label">ADMIN VERIFICATION QUEUE</span>
          <h2>Skill Verifications</h2>
          <p>
            Review student skill submissions, inspect submitted evidence, and
            approve verified badges.
          </p>
        </div>

        <div className="admin-heading-actions">
          <div className="admin-skills-total">
            <ShieldCheck size={19} />
            <div>
              <strong>{loading ? "—" : verifications.length}</strong>
              <span>Pending review</span>
            </div>
          </div>

          <button
            type="button"
            className="admin-refresh-btn"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? "admin-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="dash-card admin-filter-panel">
        <div className="admin-skills-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by student name, skill, or description..."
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
            <span>Evidence type</span>
            <select
              value={evidenceFilter}
              onChange={(e) => setEvidenceFilter(e.target.value)}
            >
              <option value="">All evidence types</option>
              {Object.entries(EVIDENCE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          {(search || evidenceFilter) && (
            <button
              type="button"
              className="admin-skills-reset"
              onClick={() => {
                setSearch("");
                setEvidenceFilter("");
              }}
            >
              <RefreshCw size={14} />
              Reset
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="login-alert" role="alert">
          <AlertCircle size={17} />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div className="dash-success-banner" role="status">
          <CheckCircle2 size={17} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {loading ? (
        <div className="dash-card admin-skills-message">
          <Loader2 size={26} className="admin-spin" />
          <p>Loading pending skill verifications...</p>
        </div>
      ) : error ? (
        <div className="dash-card admin-skills-message admin-skills-error">
          <AlertCircle size={27} />
          <h3>Unable to load verifications</h3>
          <p>{error}</p>
          <button type="button" onClick={onRefresh}>
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="dash-card admin-skills-message">
          <div className="admin-skills-empty-icon">
            <FileCheck2 size={27} />
          </div>
          <h3>
            {verifications.length === 0
              ? "Verification queue is clear"
              : "No matching requests"}
          </h3>
          <p>
            {verifications.length === 0
              ? "All student skill verification requests have been reviewed."
              : "Try adjusting your search or evidence type filter."}
          </p>
        </div>
      ) : (
        <div className="admin-verif-list">
          {filtered.map((item) => {
            const isBusy = processingId === item.verificationId;
            const note = notesById[item.verificationId] || "";

            return (
              <article
                className="dash-card admin-verif-card"
                key={item.verificationId}
              >
                <div className="admin-verif-top">
                  <div className="admin-verif-identity">
                    <div className="dash-avatar dash-avatar-fallback">
                      {item.user?.name?.charAt(0)?.toUpperCase() || "S"}
                    </div>
                    <div>
                      <h3>{item.skill?.name || "Skill"}</h3>
                      <p>
                        Submitted by <strong>{item.user?.name || "Student"}</strong>
                        {item.createdAt &&
                          ` · ${new Date(item.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}`}
                      </p>
                    </div>
                  </div>

                  <div className="admin-verif-badges">
                    {item.skill?.category && (
                      <span className="dash-tag">{item.skill.category}</span>
                    )}
                    <span className="admin-evidence-pill">
                      {EVIDENCE_LABELS[item.evidenceType] || item.evidenceType}
                    </span>
                  </div>
                </div>

                <p className="admin-verif-desc">{item.description}</p>

                {item.evidenceUrl && (
                  <a
                    href={item.evidenceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="admin-evidence-link"
                  >
                    <ExternalLink size={14} />
                    Inspect submitted evidence
                  </a>
                )}

                <div className="admin-verif-review-box">
                  <div className="admin-quick-notes">
                    <span>Quick note:</span>
                    {QUICK_NOTES.map((preset, idx) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          handleNoteChange(item.verificationId, preset)
                        }
                        disabled={isBusy}
                      >
                        Preset {idx + 1}
                      </button>
                    ))}
                  </div>

                  <label className="admin-note-label">
                    <span>Reviewer feedback (required, min 3 chars)</span>
                    <textarea
                      rows={2}
                      maxLength={2000}
                      placeholder="Explain why this evidence is approved, needs revision, or is rejected..."
                      value={note}
                      onChange={(e) =>
                        handleNoteChange(item.verificationId, e.target.value)
                      }
                      disabled={isBusy}
                    />
                  </label>

                  <div className="admin-verif-actions">
                    <button
                      type="button"
                      className="admin-btn-approve"
                      disabled={isBusy}
                      onClick={() => handleReview(item, "APPROVED")}
                    >
                      {isBusy ? (
                        <Loader2 size={15} className="admin-spin" />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                      Approve
                    </button>

                    <button
                      type="button"
                      className="admin-btn-revision"
                      disabled={isBusy}
                      onClick={() => handleReview(item, "REVISION_REQUESTED")}
                    >
                      <RotateCcw size={15} />
                      Request Revision
                    </button>

                    <button
                      type="button"
                      className="admin-btn-reject"
                      disabled={isBusy}
                      onClick={() => handleReview(item, "REJECTED")}
                    >
                      <XCircle size={15} />
                      Reject
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default AdminVerificationsTab;
