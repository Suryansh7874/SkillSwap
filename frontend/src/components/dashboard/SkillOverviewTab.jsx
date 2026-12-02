import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";

const SKILL_CATEGORIES = [
  "Technology",
  "Design",
  "Data & Analytics",
  "Creative Skills",
  "Communication",
  "Business",
];

const PROFICIENCY_OPTIONS = [
  { value: "", label: "Not specified" },
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

const SkillListCard = ({
  title,
  kicker,
  icon,
  variant,
  items,
  emptyText,
  deletingId,
  onDelete,
}) => (
  <article className="dash-card">
    <div className="dash-card-head">
      <div>
        <div className="section-kicker">{kicker}</div>
        <h3>
          {icon}
          <span>{title}</span>
        </h3>
      </div>
      <span className={`dash-count-badge ${variant}`}>{items.length}</span>
    </div>

    {items.length === 0 ? (
      <div className="dash-empty-box">
        <p>{emptyText}</p>
      </div>
    ) : (
      <ul className="dash-skill-list">
        {items.map((item) => (
          <li className="dash-skill-item" key={item.userSkillId}>
            <div className="dash-skill-info">
              <strong>{item.skill?.name}</strong>
              <div className="dash-skill-tags">
                {item.skill?.category && (
                  <span className="dash-tag">{item.skill.category}</span>
                )}
                {item.proficiency && (
                  <span className={`dash-tag proficiency-${variant}`}>
                    {item.proficiency.charAt(0) +
                      item.proficiency.slice(1).toLowerCase()}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              className="dash-icon-danger"
              onClick={() => onDelete(item.userSkillId)}
              disabled={deletingId === item.userSkillId}
              aria-label={`Remove ${item.skill?.name}`}
              title={`Remove ${item.skill?.name}`}
            >
              {deletingId === item.userSkillId ? (
                <Loader2 size={15} className="login-spinner" />
              ) : (
                <Trash2 size={15} />
              )}
            </button>
          </li>
        ))}
      </ul>
    )}
  </article>
);

const SkillOverviewTab = ({
  skills,
  skillsLoading,
  quickMatches,
  onAddSkill,
  onDeleteSkill,
  onGoToDiscover,
  onInspectPeer,
  onOpenAICoach,
}) => {
  const [skillType, setSkillType] = useState("TEACH");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [proficiency, setProficiency] = useState("INTERMEDIATE");
  const [formError, setFormError] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const teachSkills = skills.filter((s) => s.skillType === "TEACH");
  const learnSkills = skills.filter((s) => s.skillType === "LEARN");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setFormError("Skill name must be between 2 and 50 characters.");
      return;
    }

    setAdding(true);
    try {
      await onAddSkill({
        name: trimmedName,
        category,
        skillType,
        proficiency,
      });
      setName("");
      setCategory("");
    } catch (error) {
      const apiData = error.response?.data;
      setFormError(
        apiData?.errors?.[0]?.message ||
          apiData?.message ||
          "Could not add skill. Please try again."
      );
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (userSkillId) => {
    setDeletingId(userSkillId);
    try {
      await onDeleteSkill(userSkillId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="dash-overview-grid">
      {/* LEFT: MY SKILLS + QUICK DISCOVER */}
      <div className="dash-main-col">
        {skillsLoading ? (
          <div className="dash-card dash-loading-card">
            <Loader2 size={22} className="login-spinner" />
            <span>Loading your skill tree...</span>
          </div>
        ) : (
          <div className="dash-skills-pair">
            <SkillListCard
              title="Skills I Teach"
              kicker="SHARE YOUR EXPERTISE"
              icon={<Sparkles size={17} />}
              variant="teach"
              items={teachSkills}
              emptyText="You haven't added any teaching skills yet. Share something you know on the right!"
              deletingId={deletingId}
              onDelete={handleDelete}
            />

            <SkillListCard
              title="Skills I Want to Learn"
              kicker="SPARK YOUR CURIOSITY"
              icon={<BookOpen size={17} />}
              variant="learn"
              items={learnSkills}
              emptyText="No learning goals yet. Add a skill you want to explore from fellow students."
              deletingId={deletingId}
              onDelete={handleDelete}
            />
          </div>
        )}

        {/* QUICK COMMUNITY SPOTLIGHT */}
        <article className="dash-card dash-spotlight-card">
          <div className="dash-card-head">
            <div>
              <div className="section-kicker">COMMUNITY SPOTLIGHT</div>
              <h3>Learners sharing right now</h3>
            </div>

            <button
              type="button"
              className="dash-link-btn"
              onClick={onGoToDiscover}
            >
              Explore all <ArrowRight size={15} />
            </button>
          </div>

          {quickMatches.length === 0 ? (
            <div className="dash-empty-box">
              <p>
                No community listings found yet. Check back soon or explore the
                Discover tab!
              </p>
            </div>
          ) : (
            <div className="dash-spotlight-grid">
              {quickMatches.map((item) => (
                <button
                  type="button"
                  key={item.userSkillId}
                  className="dash-mini-peer"
                  onClick={() => onInspectPeer(item.user.userId)}
                >
                  <div className="dash-mini-peer-top">
                    <span className="dash-avatar dash-avatar-sm dash-avatar-fallback">
                      {item.user.name?.charAt(0)?.toUpperCase() || "S"}
                    </span>
                    <div>
                      <strong>{item.user.name}</strong>
                      <small>
                        {item.user.college ||
                          item.user.department ||
                          "SkillSwap learner"}
                      </small>
                    </div>
                  </div>

                  <div className="dash-mini-peer-skill">
                    <span
                      className={`dash-mode-pill ${item.skillType.toLowerCase()}`}
                    >
                      {item.skillType === "TEACH" ? "Teaches" : "Learning"}
                    </span>
                    <strong>{item.skill.name}</strong>
                  </div>
                </button>
              ))}
            </div>
          )}
        </article>
      </div>

      {/* RIGHT: ADD SKILL CARD */}
      <aside className="dash-side-col">
        <article className="dash-card dash-add-card">
          <div className="section-kicker">GROW YOUR PROFILE</div>
          <h3>Add a new skill</h3>
          <p className="dash-card-sub">
            List what you can teach or what you&apos;d love to learn from peers.
          </p>

          <form className="dash-form" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className="login-alert" role="alert">
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <div className="dash-segment" role="group" aria-label="Skill type">
              <button
                type="button"
                className={skillType === "TEACH" ? "active" : ""}
                onClick={() => setSkillType("TEACH")}
              >
                I can Teach
              </button>
              <button
                type="button"
                className={skillType === "LEARN" ? "active" : ""}
                onClick={() => setSkillType("LEARN")}
              >
                Want to Learn
              </button>
            </div>

            <div className="login-field">
              <label htmlFor="skill-name">Skill name</label>
              <div className="login-input-wrap">
                <input
                  id="skill-name"
                  type="text"
                  placeholder="e.g. React, Figma, Python"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError) setFormError("");
                  }}
                  maxLength={50}
                  disabled={adding}
                />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="skill-category">
                Category <span className="register-optional">(Optional)</span>
              </label>
              <div className="login-input-wrap">
                <input
                  id="skill-category"
                  type="text"
                  list="skillswap-categories"
                  placeholder="Select or type a category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={adding}
                />
                <datalist id="skillswap-categories">
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="skill-proficiency">
                {skillType === "TEACH" ? "Your level" : "Current level"}{" "}
                <span className="register-optional">(Optional)</span>
              </label>
              <div className="login-input-wrap">
                <select
                  id="skill-proficiency"
                  value={proficiency}
                  onChange={(e) => setProficiency(e.target.value)}
                  disabled={adding}
                >
                  {PROFICIENCY_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="primary-button dash-add-btn"
              disabled={adding}
            >
              {adding ? (
                <>
                  <Loader2 size={16} className="login-spinner" />
                  Adding skill...
                </>
              ) : (
                <>
                  <Plus size={16} />
                  Add to my profile
                </>
              )}
            </button>
          </form>
        </article>

        {onOpenAICoach && (
          <article className="dash-card dash-add-card" style={{ marginTop: 18 }}>
            <div className="section-kicker">AI POWERED</div>
            <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Wand2 size={17} />
              <span>SkillSwap AI Coach</span>
            </h3>
            <p className="dash-card-sub">
              Get AI skill matches, personalized next-step picks, custom
              learning roadmaps, and conflict-free session slots.
            </p>
            <div style={{ display: "grid", gap: 8 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => onOpenAICoach("matches")}
              >
                Smart Skill Matching <ArrowRight size={14} />
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => onOpenAICoach("recommendations")}
              >
                Personalized Recommendations <ArrowRight size={14} />
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => onOpenAICoach("roadmap")}
              >
                Learning Roadmap Generator <ArrowRight size={14} />
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => onOpenAICoach("sessions")}
              >
                Smart Session Suggestions <ArrowRight size={14} />
              </button>
            </div>
          </article>
        )}
      </aside>
    </div>
  );
};

export default SkillOverviewTab;
