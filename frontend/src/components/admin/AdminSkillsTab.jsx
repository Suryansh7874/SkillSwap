
import { useEffect, useState } from "react";
import {
  Search,
  BookOpen,
  GraduationCap,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Sparkles,
} from "lucide-react";

import { discoverSkills } from "../../services/skillService";
import "./AdminSkillsTab.css";

const PAGE_SIZE = 9;

const AdminSkillsTab = () => {
  const [skills, setSkills] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [skillType, setSkillType] = useState("");
  const [proficiency, setProficiency] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadSkills() {
      try {
        setLoading(true);
        setError("");

        const response = await discoverSkills({
          search,
          category,
          skillType,
          proficiency,
          page,
          limit: PAGE_SIZE,
        });

        if (!active) return;
        setSkills(response.skills || []);
        setTotal(response.total || 0);
        setTotalPages(response.totalPages || 1);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Unable to load the community skill directory."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSkills();

    return () => {
      active = false;
    };
  }, [search, category, skillType, proficiency, page, refreshTick]);

  const fetchSkills = () => setRefreshTick((prev) => prev + 1);

  const updateFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setSkillType("");
    setProficiency("");
    setPage(1);
  };

  return (
    <section className="admin-skills-page">
      <div className="admin-section-heading">
        <div>
          <span className="dash-stat-label">
            COMMUNITY MANAGEMENT
          </span>
          <h2>Skill Directory</h2>
          <p>
            Explore the skills students are teaching and learning
            across SkillSwap.
          </p>
        </div>

        <div className="admin-skills-total">
          <BookOpen size={19} />
          <div>
            <strong>{loading ? "—" : total}</strong>
            <span>Listings found</span>
          </div>
        </div>
      </div>

      <div className="dash-card admin-skills-filter-card">
        <div className="admin-skills-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search skills..."
            value={search}
            onChange={(e) =>
              updateFilter(setSearch, e.target.value)
            }
          />
        </div>

        <div className="admin-skills-filters">
          <label>
            <span>Category</span>
            <select
              value={category}
              onChange={(e) =>
                updateFilter(setCategory, e.target.value)
              }
            >
              <option value="">All categories</option>
              <option value="Technology">Technology</option>
              <option value="Design">Design</option>
              <option value="Data & Analytics">Data & Analytics</option>
              <option value="Creative Skills">Creative Skills</option>
              <option value="Communication">Communication</option>
              <option value="Business">Business</option>
            </select>
          </label>

          <label>
            <span>Skill type</span>
            <select
              value={skillType}
              onChange={(e) =>
                updateFilter(setSkillType, e.target.value)
              }
            >
              <option value="">All types</option>
              <option value="TEACH">Teaching</option>
              <option value="LEARN">Learning</option>
            </select>
          </label>

          <label>
            <span>Proficiency</span>
            <select
              value={proficiency}
              onChange={(e) =>
                updateFilter(setProficiency, e.target.value)
              }
            >
              <option value="">All levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </label>

          <button
            type="button"
            className="admin-skills-reset"
            onClick={clearFilters}
            title="Clear all filters"
          >
            <RefreshCw size={15} />
            Reset
          </button>
        </div>
      </div>

      <div className="admin-skills-results-heading">
        <div>
          <Filter size={16} />
          <span>Community listings</span>
        </div>
        <span>
          Page {page} of {totalPages}
        </span>
      </div>

      {loading ? (
        <div className="dash-card admin-skills-message">
          <RefreshCw className="admin-skills-spinner" size={25} />
          <p>Loading skill listings...</p>
        </div>
      ) : error ? (
        <div className="dash-card admin-skills-message admin-skills-error">
          <AlertCircle size={27} />
          <h3>Couldn't load skills</h3>
          <p>{error}</p>
          <button type="button" onClick={fetchSkills}>
            Try again
          </button>
        </div>
      ) : skills.length === 0 ? (
        <div className="dash-card admin-skills-message">
          <div className="admin-skills-empty-icon">
            <Sparkles size={27} />
          </div>
          <h3>No skills found</h3>
          <p>
            Try changing your search or filters to explore more
            community listings.
          </p>
          <button type="button" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="admin-skills-grid">
          {skills.map((item) => {
            const skill = item.skill || {};
            const student = item.user || {};

            return (
              <article
                className="dash-card admin-skill-card"
                key={item.userSkillId}
              >
                <div className="admin-skill-card-top">
                  <div className="admin-skill-icon">
                    {item.skillType === "TEACH" ? (
                      <GraduationCap size={21} />
                    ) : (
                      <BookOpen size={21} />
                    )}
                  </div>

                  <span
                    className={`admin-skill-type ${
                      item.skillType === "TEACH"
                        ? "teaching"
                        : "learning"
                    }`}
                  >
                    {item.skillType === "TEACH"
                      ? "Teaching"
                      : "Learning"}
                  </span>
                </div>

                <h3>{skill.name || "Unnamed skill"}</h3>

                <span className="admin-skill-category">
                  {skill.category || "Uncategorized"}
                </span>

                <div className="admin-skill-level">
                  <span>Proficiency</span>
                  <strong>
                    {item.proficiency
                      ? item.proficiency.charAt(0) +
                        item.proficiency.slice(1).toLowerCase()
                      : "Not specified"}
                  </strong>
                </div>

                <div className="admin-skill-student">
                  <div className="admin-skill-avatar">
                    {student.profilePicture ? (
                      <img
                        src={student.profilePicture}
                        alt=""
                      />
                    ) : (
                      (student.name || "S")
                        .charAt(0)
                        .toUpperCase()
                    )}
                  </div>

                  <div>
                    <strong>{student.name || "Student"}</strong>
                    <span>
                      {student.college || "College not specified"}
                    </span>
                  </div>
                </div>

                {student.department && (
                  <p className="admin-skill-department">
                    {student.department}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {!loading && !error && totalPages > 1 && (
        <div className="admin-skills-pagination">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            <ChevronLeft size={17} />
            Previous
          </button>

          <span>
            {page} / {totalPages}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
            <ChevronRight size={17} />
          </button>
        </div>
      )}
    </section>
  );
};

export default AdminSkillsTab;
