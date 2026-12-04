
import { useCallback, useEffect, useState } from "react";
import "./SkillVerificationTab.css";
import {
  ShieldCheck,
  Plus,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";

import {
  createVerification,
  getMyVerifications,
} from "../../services/verificationService";

import { getMySkills } from "../../services/skillService";

const EVIDENCE_TYPES = [
  { value: "GITHUB_PROJECT", label: "GitHub Project" },
  { value: "LIVE_DEMO", label: "Live Demo" },
  { value: "PRACTICAL_ASSESSMENT", label: "Practical Assessment" },
  { value: "CERTIFICATE", label: "Certificate" },
  { value: "OTHER", label: "Other" },
];

const STATUS_CONFIG = {
  PENDING: {
    label: "Pending Review",
    className: "pending",
    icon: Clock,
  },
  APPROVED: {
    label: "Verified",
    className: "approved",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejected",
    className: "rejected",
    icon: XCircle,
  },
  REVISION_REQUESTED: {
    label: "Revision Requested",
    className: "revision",
    icon: AlertCircle,
  },
};

const SkillVerificationTab = () => {
  const [skills, setSkills] = useState([]);
  const [verifications, setVerifications] = useState([]);

  const [selectedSkill, setSelectedSkill] = useState("");
  const [evidenceType, setEvidenceType] = useState("GITHUB_PROJECT");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [mySkills, myVerifications] = await Promise.all([
        getMySkills(),
        getMyVerifications(),
      ]);

      setSkills(Array.isArray(mySkills) ? mySkills : []);
      setVerifications(
        Array.isArray(myVerifications) ? myVerifications : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load skill verification data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getSkillId = (userSkill) =>
    userSkill.skillId || userSkill.skill?.skillId;

  const getSkillName = (userSkill) =>
    userSkill.skill?.name || userSkill.name || "Unnamed skill";

  const getVerificationSkillName = (verification) =>
    verification.skill?.name || "Skill";

  const hasActiveVerification = (skillId) =>
    verifications.some(
      (item) =>
        item.skillId === skillId &&
        ["PENDING", "APPROVED"].includes(item.status)
    );

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedSkill) {
      setError("Please select a skill.");
      return;
    }

    if (description.trim().length < 20) {
      setError("Description must contain at least 20 characters.");
      return;
    }

    if (evidenceUrl.trim()) {
      try {
        new URL(evidenceUrl.trim());
      } catch {
        setError("Please enter a valid evidence URL.");
        return;
      }
    }

    setSubmitting(true);

    try {
      await createVerification({
        skillId: selectedSkill,
        evidenceType,
        description: description.trim(),
        ...(evidenceUrl.trim()
          ? { evidenceUrl: evidenceUrl.trim() }
          : {}),
      });

      setSelectedSkill("");
      setEvidenceType("GITHUB_PROJECT");
      setEvidenceUrl("");
      setDescription("");
      setShowForm(false);

      setSuccess("Your skill verification request has been submitted.");

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit verification request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getAvailableSkills = () =>
    skills.filter((skill) => {
      const skillId = getSkillId(skill);
      return skillId && !hasActiveVerification(skillId);
    });

  if (loading) {
    return (
      <div className="dash-card dash-loading-card">
        <Loader2 size={22} className="sv-spinner" />
        Loading verification details...
      </div>
    );
  }

  return (
    <div className="sv-page">
      <section className="dash-card sv-heading">
        <div>
          <span className="section-kicker">BUILD YOUR CREDIBILITY</span>
          <h2>Skill Verification</h2>
          <p>
            Submit evidence of your skills and get them reviewed
            by the SkillSwap admin team.
          </p>
        </div>

        <div className="sv-heading-icon">
          <ShieldCheck size={28} />
        </div>
      </section>

      <div className="sv-summary">
        <div className="dash-card sv-summary-card">
          <span>Total requests</span>
          <strong>{verifications.length}</strong>
        </div>

        <div className="dash-card sv-summary-card">
          <span>Verified skills</span>
          <strong>
            {verifications.filter((item) => item.status === "APPROVED").length}
          </strong>
        </div>

        <div className="dash-card sv-summary-card">
          <span>Awaiting review</span>
          <strong>
            {verifications.filter((item) => item.status === "PENDING").length}
          </strong>
        </div>
      </div>

      {error && <div className="sv-alert error">{error}</div>}
      {success && <div className="sv-alert success">{success}</div>}

      <div className="sv-toolbar">
        <div>
          <h3>Your verification requests</h3>
          <p>Track the review status of your submitted evidence.</p>
        </div>

        <div className="sv-toolbar-actions">
          <button
            className="sv-refresh-btn"
            onClick={loadData}
            disabled={loading}
            aria-label="Refresh verification requests"
          >
            <RefreshCw size={16} />
          </button>

          <button
            className="sv-primary-btn"
            onClick={() => {
              setError("");
              setSuccess("");
              setShowForm((value) => !value);
            }}
          >
            <Plus size={16} />
            Request verification
          </button>
        </div>
      </div>

      {showForm && (
        <form className="dash-card sv-form" onSubmit={handleSubmit}>
          <div className="dash-card-head">
            <div>
              <span className="section-kicker">SUBMIT EVIDENCE</span>
              <h3>New verification request</h3>
            </div>
          </div>

          <label>
            Select skill
            <select
              value={selectedSkill}
              onChange={(event) => setSelectedSkill(event.target.value)}
              required
            >
              <option value="">Choose one of your skills</option>
              {getAvailableSkills().map((skill) => (
                <option key={getSkillId(skill)} value={getSkillId(skill)}>
                  {getSkillName(skill)}
                </option>
              ))}
            </select>
          </label>

          {getAvailableSkills().length === 0 && (
            <p className="sv-info">
              All your skills already have a pending or approved
              verification request. You can submit another request
              if an earlier request was rejected or sent back for revision.
            </p>
          )}

          <label>
            Evidence type
            <select
              value={evidenceType}
              onChange={(event) => setEvidenceType(event.target.value)}
            >
              {EVIDENCE_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Evidence URL <span>(optional)</span>
            <input
              type="url"
              value={evidenceUrl}
              onChange={(event) => setEvidenceUrl(event.target.value)}
              placeholder="https://github.com/your-project"
            />
          </label>

          <label>
            Describe your experience and evidence
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              minLength={20}
              maxLength={2000}
              rows={5}
              placeholder="Explain what you have built, what you know, and how your evidence demonstrates this skill..."
              required
            />
            <small>{description.length}/2000 characters (minimum 20)</small>
          </label>

          <div className="sv-form-actions">
            <button
              type="button"
              className="sv-secondary-btn"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="sv-primary-btn"
              disabled={submitting || getAvailableSkills().length === 0}
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="sv-spinner" />
                  Submitting...
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  Submit for review
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {verifications.length === 0 ? (
        <div className="dash-card sv-empty">
          <ShieldCheck size={34} />
          <h3>No verification requests yet</h3>
          <p>
            Submit evidence for one of your skills to start the
            verification process.
          </p>

          {!showForm && (
            <button
              className="sv-primary-btn"
              onClick={() => setShowForm(true)}
            >
              <Plus size={16} />
              Verify a skill
            </button>
          )}
        </div>
      ) : (
        <div className="sv-list">
          {verifications.map((verification) => {
            const config =
              STATUS_CONFIG[verification.status] ||
              STATUS_CONFIG.PENDING;

            const StatusIcon = config.icon;

            return (
              <article
                className="dash-card sv-request-card"
                key={verification.verificationId}
              >
                <div className="sv-request-top">
                  <div>
                    <span className="section-kicker">SKILL VERIFICATION</span>
                    <h3>{getVerificationSkillName(verification)}</h3>
                  </div>

                  <span className={`sv-status ${config.className}`}>
                    <StatusIcon size={14} />
                    {config.label}
                  </span>
                </div>

                <p className="sv-description">
                  {verification.description}
                </p>

                <div className="sv-evidence-meta">
                  <span>
                    <strong>Evidence:</strong>{" "}
                    {EVIDENCE_TYPES.find(
                      (item) => item.value === verification.evidenceType
                    )?.label || verification.evidenceType}
                  </span>

                  {verification.evidenceUrl && (
                    <a
                      href={verification.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View evidence <ExternalLink size={13} />
                    </a>
                  )}
                </div>

                {verification.reviewerNote && (
                  <div className="sv-review-note">
                    <strong>Admin feedback</strong>
                    <p>{verification.reviewerNote}</p>
                  </div>
                )}

                <div className="sv-request-footer">
                  <small>
                    Submitted{" "}
                    {verification.createdAt
                      ? new Date(verification.createdAt).toLocaleDateString()
                      : "recently"}
                  </small>

                  {verification.status === "REVISION_REQUESTED" && (
                    <button
                      className="sv-secondary-btn"
                      onClick={() => {
                        setSelectedSkill(verification.skillId);
                        setEvidenceType(verification.evidenceType);
                        setEvidenceUrl(verification.evidenceUrl || "");
                        setDescription("");
                        setShowForm(true);
                      }}
                    >
                      <RefreshCw size={14} />
                      Submit revised request
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SkillVerificationTab;
