
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  GraduationCap,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
  Target,
  Layers3,
  Compass,
  Users,
  Lightbulb,
} from "lucide-react";

import "./SkillOverviewTab.css";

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
  subtitle,
  icon: Icon,
  variant,
  items,
  emptyText,
  deletingId,
  onDelete,
}) => (
  <article className={`skills-collection-card ${variant}`}>
    <div className="skills-collection-header">
      <div className={`skills-collection-icon ${variant}`}>
        <Icon size={21} />
      </div>

      <div className="skills-collection-title">
        <span>{subtitle}</span>
        <h3>{title}</h3>
      </div>

      <span className={`skills-collection-count ${variant}`}>
        {items.length}
      </span>
    </div>

    {items.length === 0 ? (
      <div className="skills-collection-empty">
        <div className={`skills-empty-symbol ${variant}`}>
          <Icon size={25} />
        </div>
        <p>{emptyText}</p>
      </div>
    ) : (
      <div className="skills-collection-list">
        {items.map((item) => (
          <div
            className="skills-collection-item"
            key={item.userSkillId}
          >
            <div className={`skills-item-marker ${variant}`} />

            <div className="skills-item-content">
              <strong>{item.skill?.name || "Unnamed skill"}</strong>

              <div className="skills-item-tags">
                {item.skill?.category && (
                  <span>{item.skill.category}</span>
                )}

                {item.proficiency && (
                  <span>
                    {item.proficiency.charAt(0) +
                      item.proficiency.slice(1).toLowerCase()}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              className="skills-delete-button"
              onClick={() => onDelete(item.userSkillId)}
              disabled={deletingId === item.userSkillId}
              aria-label={`Remove ${item.skill?.name || "skill"}`}
              title="Remove skill"
            >
              {deletingId === item.userSkillId ? (
                <Loader2 size={16} className="skills-spin" />
              ) : (
                <Trash2 size={16} />
              )}
            </button>
          </div>
        ))}
      </div>
    )}
  </article>
);

const SkillOverviewTab = ({
  skills = [],
  skillsLoading,
  quickMatches = [],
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
  const [deleteError, setDeleteError] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const teachSkills = useMemo(
    () => skills.filter((skill) => skill.skillType === "TEACH"),
    [skills]
  );

  const learnSkills = useMemo(
    () => skills.filter((skill) => skill.skillType === "LEARN"),
    [skills]
  );

  const totalSkills = teachSkills.length + learnSkills.length;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setFormError("Skill name must be between 2 and 50 characters.");
      return;
    }

    setAdding(true);

    try {
      const payload = {
        name: trimmedName,
        skillType,
      };

      if (category.trim()) {
        payload.category = category.trim();
      }

      if (proficiency) {
        payload.proficiency = proficiency;
      }

      await onAddSkill(payload);

      setName("");
      setCategory("");
      setProficiency("INTERMEDIATE");
    } catch (error) {
      const apiData = error.response?.data;

      setFormError(
        apiData?.errors?.[0]?.message ||
          apiData?.message ||
          error.message ||
          "Could not add skill. Please try again."
      );
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (userSkillId) => {
    setDeletingId(userSkillId);
    setDeleteError("");

    try {
      await onDeleteSkill(userSkillId);
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          "Could not remove this skill. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="skills-overview">
      {/* HEADER */}
      <section className="skills-page-header">
        <div className="skills-header-copy">
          <div className="skills-eyebrow">
            <Sparkles size={14} />
            YOUR LEARNING UNIVERSE
          </div>

          <h2>
            Your skills, your <span>superpower.</span>
          </h2>

          <p>
            Share your expertise, explore new interests, and
            build meaningful learning connections.
          </p>
        </div>

        <div className="skills-header-art">
          <div className="skills-art-orbit orbit-one" />
          <div className="skills-art-orbit orbit-two" />

          <div className="skills-art-center">
            <Layers3 size={34} />
          </div>

          <span className="skills-art-star star-one">✦</span>
          <span className="skills-art-star star-two">✧</span>
          <span className="skills-art-star star-three">✦</span>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="skills-stats">
        <article className="skills-stat-card">
          <div className="skills-stat-icon teach">
            <GraduationCap size={21} />
          </div>

          <div className="skills-stat-info">
            <span>SHARED EXPERTISE</span>
            <strong>{teachSkills.length}</strong>
            <small>Skills you can teach</small>
          </div>

          <div className="skills-stat-decoration">↗</div>
        </article>

        <article className="skills-stat-card">
          <div className="skills-stat-icon learn">
            <BookOpen size={21} />
          </div>

          <div className="skills-stat-info">
            <span>LEARNING GOALS</span>
            <strong>{learnSkills.length}</strong>
            <small>Skills you want to learn</small>
          </div>

          <div className="skills-stat-decoration">✧</div>
        </article>

        <article className="skills-stat-card">
          <div className="skills-stat-icon total">
            <Target size={21} />
          </div>

          <div className="skills-stat-info">
            <span>YOUR COLLECTION</span>
            <strong>{totalSkills}</strong>
            <small>Total listed skills</small>
          </div>

          <div className="skills-stat-decoration">✦</div>
        </article>
      </section>

      {/* MAIN CONTENT */}
      <section className="skills-main-grid">
        {/* COMMUNITY */}
        <div className="skills-community-panel">
          <div className="skills-panel-heading">
            <div>
              <span className="skills-section-label">
                <Users size={13} />
                YOUR COMMUNITY
              </span>

              <h3>Community spotlight</h3>

              <p>
                Students sharing knowledge and learning together.
              </p>
            </div>

            <button
              type="button"
              className="skills-text-link"
              onClick={onGoToDiscover}
            >
              Explore all <ArrowRight size={15} />
            </button>
          </div>

          {quickMatches.length === 0 ? (
            <div className="skills-community-empty">
              <div className="skills-empty-icon">
                <Compass size={25} />
              </div>

              <h4>Your community is waiting</h4>

              <p>
                Explore Discover to find students with skills
                you can exchange.
              </p>

              <button
                type="button"
                onClick={onGoToDiscover}
              >
                Discover students <ArrowRight size={15} />
              </button>
            </div>
          ) : (
            <div className="skills-peer-grid">
              {quickMatches.map((item) => (
                <button
                  type="button"
                  key={item.userSkillId}
                  className="skills-peer-card"
                  onClick={() =>
                    item.user?.userId &&
                    onInspectPeer?.(item.user.userId)
                  }
                >
                  <div className="skills-peer-top">
                    <div className="skills-peer-avatar">
                      {item.user?.profilePicture ? (
                        <img
                          src={item.user.profilePicture}
                          alt={item.user?.name || "Student"}
                        />
                      ) : (
                        item.user?.name?.charAt(0)?.toUpperCase() || "S"
                      )}
                    </div>

                    <div className="skills-peer-info">
                      <strong>
                        {item.user?.name || "Student"}
                      </strong>

                      <span>
                        {item.user?.college ||
                          item.user?.department ||
                          "SkillSwap learner"}
                      </span>
                    </div>

                    <ArrowRight
                      size={15}
                      className="skills-peer-arrow"
                    />
                  </div>

                  <div className="skills-peer-skill">
                    <span
                      className={
                        item.skillType === "TEACH"
                          ? "teaching"
                          : "learning"
                      }
                    >
                      {item.skillType === "TEACH"
                        ? "TEACHING"
                        : "LEARNING"}
                    </span>

                    <strong>
                      {item.skill?.name || "Skill"}
                    </strong>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* SIDEBAR */}
        <aside className="skills-sidebar">
          {/* ADD SKILL */}
          <article className="skills-add-panel">
            <div className="skills-add-top">
              <div className="skills-add-icon">
                <Plus size={20} />
              </div>

              <span className="skills-section-label">
                BUILD YOUR PROFILE
              </span>
            </div>

            <h3>Add a new skill</h3>

            <p className="skills-add-description">
              Every skill you share creates a new opportunity.
            </p>

            <form
              onSubmit={handleSubmit}
              className="skills-add-form"
            >
              {formError && (
                <div className="skills-form-error" role="alert">
                  <AlertCircle size={15} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="skills-type-switch">
                <button
                  type="button"
                  className={skillType === "TEACH" ? "active teach" : ""}
                  onClick={() => setSkillType("TEACH")}
                  disabled={adding}
                >
                  <GraduationCap size={15} />
                  Teach
                </button>

                <button
                  type="button"
                  className={skillType === "LEARN" ? "active learn" : ""}
                  onClick={() => setSkillType("LEARN")}
                  disabled={adding}
                >
                  <BookOpen size={15} />
                  Learn
                </button>
              </div>

              <div className="skills-form-field">
                <label htmlFor="skill-name">Skill name</label>

                <input
                  id="skill-name"
                  type="text"
                  placeholder="e.g. React, Figma, Python"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setFormError("");
                  }}
                  maxLength={50}
                  disabled={adding}
                  required
                />
              </div>

              <div className="skills-form-field">
                <label htmlFor="skill-category">
                  Category <span>Optional</span>
                </label>

                <input
                  id="skill-category"
                  type="text"
                  list="skillswap-categories"
                  placeholder="Choose a category"
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value)
                  }
                  disabled={adding}
                />

                <datalist id="skillswap-categories">
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <div className="skills-form-field">
                <label htmlFor="skill-proficiency">
                  {skillType === "TEACH"
                    ? "Your level"
                    : "Current level"}

                  <span>Optional</span>
                </label>

                <select
                  id="skill-proficiency"
                  value={proficiency}
                  onChange={(event) =>
                    setProficiency(event.target.value)
                  }
                  disabled={adding}
                >
                  {PROFICIENCY_OPTIONS.map((option) => (
                    <option
                      key={option.label}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="skills-submit-button"
                disabled={adding || !name.trim()}
              >
                {adding ? (
                  <>
                    <Loader2
                      size={16}
                      className="skills-spin"
                    />
                    Adding skill...
                  </>
                ) : (
                  <>
                    <Plus size={17} />
                    Add to my profile
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          </article>

          {/* AI COACH */}
          {onOpenAICoach && (
            <article className="skills-ai-panel">
              <div className="skills-ai-heading">
                <div className="skills-ai-icon">
                  <Wand2 size={19} />
                </div>

                <span>YOUR PERSONAL GUIDE</span>
              </div>

              <h3>Meet your AI Coach</h3>

              <p>
                Get smarter matches, personalized guidance,
                and learning roadmaps.
              </p>

              <div className="skills-ai-actions">
                <button
                  type="button"
                  onClick={() => onOpenAICoach("matches")}
                >
                  <Users size={15} />
                  Smart skill matching
                  <ArrowRight size={14} />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onOpenAICoach("recommendations")
                  }
                >
                  <Sparkles size={15} />
                  Recommendations
                  <ArrowRight size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAICoach("roadmap")}
                >
                  <Target size={15} />
                  Learning roadmap
                  <ArrowRight size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAICoach("sessions")}
                >
                  <Lightbulb size={15} />
                  Session suggestions
                  <ArrowRight size={14} />
                </button>
              </div>
            </article>
          )}
        </aside>
      </section>

      {/* SKILL COLLECTION */}
      <section className="skills-collection-section">
        <div className="skills-collection-intro">
          <div>
            <span className="skills-section-label">
              <Layers3 size={14} />
              YOUR SKILL LIBRARY
            </span>

            <h3>What you teach & what you learn</h3>

            <p>
              Your growing collection of knowledge and goals.
            </p>
          </div>

          <div className="skills-library-total">
            <span>COLLECTION</span>
            <strong>{totalSkills} skills</strong>
          </div>
        </div>

        {deleteError && (
          <div className="skills-form-error" role="alert">
            <AlertCircle size={15} />
            <span>{deleteError}</span>
          </div>
        )}

        {skillsLoading ? (
          <div className="skills-loading">
            <Loader2 size={23} className="skills-spin" />
            <span>Loading your skill collection...</span>
          </div>
        ) : (
          <div className="skills-collection-grid">
            <SkillListCard
              title="Skills I Teach"
              subtitle="SHARE YOUR EXPERTISE"
              icon={GraduationCap}
              variant="teach"
              items={teachSkills}
              emptyText="Your teaching journey starts here. Add a skill you can share with fellow students."
              deletingId={deletingId}
              onDelete={handleDelete}
            />

            <SkillListCard
              title="Skills I Want to Learn"
              subtitle="EXPLORE SOMETHING NEW"
              icon={BookOpen}
              variant="learn"
              items={learnSkills}
              emptyText="Every great journey starts with curiosity. Add something you would love to learn."
              deletingId={deletingId}
              onDelete={handleDelete}
            />
          </div>
        )}
      </section>
    </div>
  );
};

export default SkillOverviewTab;
