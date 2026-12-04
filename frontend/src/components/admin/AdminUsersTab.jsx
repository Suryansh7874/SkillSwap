import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import {
  getAdminUsers,
  getUserReviews,
  getVerifiedSkillsForUser,
} from "../../services/adminService";
import { getPublicProfile } from "../../services/profileService";

const PAGE_SIZE = 9;

const StudentInspectorModal = ({ userId, onClose }) => {
  const [profile, setProfile] = useState(null);
  const [verifiedSkills, setVerifiedSkills] = useState([]);
  const [reviewsData, setReviewsData] = useState({
    reviews: [],
    statistics: { averageRating: 0, totalReviews: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDetails() {
      try {
        setLoading(true);
        setError("");

        const [pubRes, verifRes, revRes] = await Promise.all([
          getPublicProfile(userId),
          getVerifiedSkillsForUser(userId).catch(() => []),
          getUserReviews(userId).catch(() => ({
            reviews: [],
            statistics: { averageRating: 0, totalReviews: 0 },
          })),
        ]);

        if (!active) return;
        setProfile(pubRes);
        setVerifiedSkills(verifRes);
        setReviewsData(revRes);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Unable to load student profile."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetails();

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      active = false;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [userId, onClose]);

  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Inspect student profile"
      onClick={onClose}
    >
      <div
        className="dash-modal admin-user-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="dash-modal-close"
          onClick={onClose}
          aria-label="Close student profile"
        >
          <X size={18} />
        </button>

        {loading ? (
          <div className="dash-modal-state">
            <Loader2 size={24} className="admin-spin" />
            <span>Loading student details...</span>
          </div>
        ) : error ? (
          <div className="dash-modal-state">
            <p>{error}</p>
          </div>
        ) : profile ? (
          <div className="dash-modal-body">
            <div className="dash-modal-header">
              {profile.profilePicture && !imgFailed ? (
                <img
                  src={profile.profilePicture}
                  alt={profile.name}
                  className="dash-avatar dash-avatar-lg"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="dash-avatar dash-avatar-lg dash-avatar-fallback">
                  {profile.name?.charAt(0)?.toUpperCase() || "S"}
                </div>
              )}

              <div>
                <div className="section-kicker">STUDENT PROFILE</div>
                <h3>{profile.name}</h3>
                <p className="dash-modal-campus">
                  {profile.college && (
                    <span>
                      <Building2 size={13} />
                      {profile.college}
                    </span>
                  )}
                  {profile.department && (
                    <span>
                      <GraduationCap size={13} />
                      {profile.department}
                    </span>
                  )}
                  {reviewsData.statistics?.totalReviews > 0 && (
                    <span>
                      <Star size={13} />
                      {Number(reviewsData.statistics.averageRating).toFixed(1)}{" "}
                      ({reviewsData.statistics.totalReviews} reviews)
                    </span>
                  )}
                </p>
              </div>
            </div>

            {profile.bio && <p className="dash-modal-bio">{profile.bio}</p>}

            {verifiedSkills.length > 0 && (
              <div className="admin-inspector-verified">
                <h4>
                  <ShieldCheck size={15} /> Verified Skills (
                  {verifiedSkills.length})
                </h4>
                <div className="admin-verified-chips">
                  {verifiedSkills.map((v) => (
                    <span className="admin-verified-chip" key={v.verificationId}>
                      <ShieldCheck size={13} />
                      {v.skill?.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="dash-modal-skills-grid">
              <div className="dash-modal-skill-col">
                <h4>
                  <Sparkles size={15} /> Can Teach (
                  {profile.skillsToTeach?.length || 0})
                </h4>
                {profile.skillsToTeach?.length ? (
                  <div className="dash-skill-pills">
                    {profile.skillsToTeach.map((item) => (
                      <div className="dash-pill teach" key={item.userSkillId}>
                        <strong>{item.skill?.name}</strong>
                        {item.proficiency && (
                          <span>{item.proficiency.toLowerCase()}</span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="dash-muted-empty">No teaching skills listed.</p>
                )}
              </div>

              <div className="dash-modal-skill-col">
                <h4>
                  <BookOpen size={15} /> Wants to Learn (
                  {profile.skillsToLearn?.length || 0})
                </h4>
                {profile.skillsToLearn?.length ? (
                  <div className="dash-skill-pills">
                    {profile.skillsToLearn.map((item) => (
                      <div className="dash-pill learn" key={item.userSkillId}>
                        <strong>{item.skill?.name}</strong>
                        {item.proficiency && (
                          <span>{item.proficiency.toLowerCase()}</span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="dash-muted-empty">No learning goals listed.</p>
                )}
              </div>
            </div>

            {reviewsData.reviews?.length > 0 && (
              <div className="admin-inspector-reviews">
                <h4>Recent Peer Feedback</h4>
                <div className="admin-review-list">
                  {reviewsData.reviews.slice(0, 3).map((rev) => (
                    <div className="admin-review-item" key={rev.reviewId}>
                      <div>
                        <strong>{rev.reviewer?.name || "Student"}</strong>
                        <span>★ {rev.rating}/5</span>
                      </div>
                      {rev.feedback && <p>{rev.feedback}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};

const AdminUsersTab = () => {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [search, setSearch] = useState("");
  const [college, setCollege] = useState("");
  const [department, setDepartment] = useState("");
  const [skill, setSkill] = useState("");
  const [skillType, setSkillType] = useState("");
  const [page, setPage] = useState(1);

  const [selectedUserId, setSelectedUserId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        setLoading(true);
        setError("");

        const res = await getAdminUsers({
          search,
          college,
          department,
          skill,
          skillType,
          page,
          limit: PAGE_SIZE,
        });

        if (!active) return;
        setUsers(res.data || []);
        setPagination({
          page: res.pagination?.page || page,
          total: res.pagination?.total || 0,
          totalPages: Math.max(res.pagination?.totalPages || 1, 1),
        });
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Unable to load student directory."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUsers();
    return () => {
      active = false;
    };
  }, [search, college, department, skill, skillType, page, refreshTick]);

  const updateFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setCollege("");
    setDepartment("");
    setSkill("");
    setSkillType("");
    setPage(1);
  };

  return (
    <section className="admin-tab-section">
      <div className="admin-section-heading">
        <div>
          <span className="dash-stat-label">STUDENT DIRECTORY</span>
          <h2>Active Students</h2>
          <p>
            Search and inspect active learners across campuses, departments, and
            skill tracks.
          </p>
        </div>

        <div className="admin-heading-actions">
          <div className="admin-skills-total">
            <Users size={19} />
            <div>
              <strong>{loading ? "—" : pagination.total}</strong>
              <span>Active students</span>
            </div>
          </div>

          <button
            type="button"
            className="admin-refresh-btn"
            onClick={() => setRefreshTick((t) => t + 1)}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? "admin-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="dash-card admin-filter-panel">
        <div className="admin-users-filter-grid">
          <div className="admin-skills-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search student name..."
              value={search}
              onChange={(e) => updateFilter(setSearch, e.target.value)}
            />
          </div>

          <div className="admin-skills-search">
            <Building2 size={17} />
            <input
              type="text"
              placeholder="Filter by college..."
              value={college}
              onChange={(e) => updateFilter(setCollege, e.target.value)}
            />
          </div>

          <div className="admin-skills-search">
            <GraduationCap size={17} />
            <input
              type="text"
              placeholder="Filter by department..."
              value={department}
              onChange={(e) => updateFilter(setDepartment, e.target.value)}
            />
          </div>

          <div className="admin-skills-search">
            <BookOpen size={17} />
            <input
              type="text"
              placeholder="Filter by skill..."
              value={skill}
              onChange={(e) => updateFilter(setSkill, e.target.value)}
            />
          </div>
        </div>

        <div className="admin-filter-row">
          <label>
            <span>Skill role</span>
            <select
              value={skillType}
              onChange={(e) => updateFilter(setSkillType, e.target.value)}
            >
              <option value="">All students</option>
              <option value="TEACH">Has teaching skills</option>
              <option value="LEARN">Has learning goals</option>
            </select>
          </label>

          {(search || college || department || skill || skillType) && (
            <button
              type="button"
              className="admin-skills-reset"
              onClick={resetFilters}
            >
              <RefreshCw size={14} />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="dash-card admin-skills-message">
          <Loader2 size={26} className="admin-spin" />
          <p>Loading student directory...</p>
        </div>
      ) : error ? (
        <div className="dash-card admin-skills-message admin-skills-error">
          <AlertCircle size={27} />
          <h3>Unable to load students</h3>
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
          >
            Try again
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="dash-card admin-skills-message">
          <div className="admin-skills-empty-icon">
            <Users size={27} />
          </div>
          <h3>No matching students</h3>
          <p>Try widening your search or clearing active filters.</p>
          <button type="button" onClick={resetFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="admin-users-grid">
          {users.map((student) => (
            <article className="dash-card admin-user-card" key={student.userId}>
              <div className="admin-user-card-head">
                {student.profilePicture ? (
                  <img
                    src={student.profilePicture}
                    alt={student.name}
                    className="dash-avatar"
                  />
                ) : (
                  <div className="dash-avatar dash-avatar-fallback">
                    {student.name?.charAt(0)?.toUpperCase() || "S"}
                  </div>
                )}

                <div className="admin-user-meta">
                  <h3>{student.name}</h3>
                  <span>
                    {[student.college, student.department]
                      .filter(Boolean)
                      .join(" · ") || "Campus not specified"}
                  </span>
                </div>
              </div>

              {student.bio && <p className="admin-user-bio">{student.bio}</p>}

              <div className="admin-user-skill-rows">
                <div>
                  <span className="admin-mini-label">
                    Teaches ({student.skillsToTeach?.length || 0})
                  </span>
                  <div className="admin-mini-chips">
                    {student.skillsToTeach?.length ? (
                      student.skillsToTeach.slice(0, 3).map((s) => (
                        <span className="dash-tag proficiency-teach" key={s.name}>
                          {s.name}
                        </span>
                      ))
                    ) : (
                      <span className="dash-muted-empty">None listed</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="admin-mini-label">
                    Learns ({student.skillsToLearn?.length || 0})
                  </span>
                  <div className="admin-mini-chips">
                    {student.skillsToLearn?.length ? (
                      student.skillsToLearn.slice(0, 3).map((s) => (
                        <span className="dash-tag proficiency-learn" key={s.name}>
                          {s.name}
                        </span>
                      ))
                    ) : (
                      <span className="dash-muted-empty">None listed</span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="secondary-button admin-inspect-btn"
                onClick={() => setSelectedUserId(student.userId)}
              >
                Inspect Profile <span>↗</span>
              </button>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && pagination.totalPages > 1 && (
        <div className="admin-skills-pagination">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={17} />
            Previous
          </button>
          <span>
            {page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() =>
              setPage((p) => Math.min(pagination.totalPages, p + 1))
            }
          >
            Next
            <ChevronRight size={17} />
          </button>
        </div>
      )}

      {selectedUserId && (
        <StudentInspectorModal
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      )}
    </section>
  );
};

export default AdminUsersTab;
