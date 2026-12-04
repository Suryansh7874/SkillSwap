import { useMemo } from "react";
import {
  BarChart3,
  BookOpen,
  Building2,
  GraduationCap,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";

const countBy = (items, getKey) => {
  const map = new Map();
  items.forEach((item) => {
    const key = getKey(item);
    if (!key) return;
    map.set(key, (map.get(key) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
};

const AdminAnalyticsTab = ({ snapshot, loading, onRefresh }) => {
  const metrics = useMemo(() => {
    const skillRows = snapshot?.skillsData?.skills || [];
    const userRows = snapshot?.usersData?.data || [];
    const groups = snapshot?.groups || [];
    const pending = snapshot?.pendingVerifications || [];

    const teachCount = skillRows.filter((s) => s.skillType === "TEACH").length;
    const learnCount = skillRows.filter((s) => s.skillType === "LEARN").length;
    const totalSampleSkills = Math.max(skillRows.length, 1);

    const categories = countBy(
      skillRows,
      (s) => s.skill?.category || "Uncategorized"
    ).slice(0, 6);

    const proficiencies = countBy(skillRows, (s) =>
      s.proficiency
        ? s.proficiency.charAt(0) + s.proficiency.slice(1).toLowerCase()
        : "Unspecified"
    );

    const topSkills = countBy(skillRows, (s) => s.skill?.name).slice(0, 6);
    const topColleges = countBy(
      userRows,
      (u) => u.college?.trim() || null
    ).slice(0, 5);

    const totalGroupMembers = groups.reduce(
      (sum, g) => sum + (g._count?.members ?? 0),
      0
    );

    return {
      totalUsers: snapshot?.dbHealth?.totalUsers ?? null,
      activeStudents: snapshot?.usersData?.pagination?.total ?? userRows.length,
      totalSkillListings: snapshot?.skillsData?.total ?? skillRows.length,
      sampledSkillsCount: skillRows.length,
      sampledUsersCount: userRows.length,
      teachCount,
      learnCount,
      teachPct: Math.round((teachCount / totalSampleSkills) * 100),
      learnPct: Math.round((learnCount / totalSampleSkills) * 100),
      categories,
      proficiencies,
      topSkills,
      topColleges,
      groupCount: groups.length,
      totalGroupMembers,
      pendingVerifications: pending.length,
    };
  }, [snapshot]);

  const maxCategory = Math.max(
    1,
    ...metrics.categories.map((c) => c.count)
  );
  const maxSkill = Math.max(1, ...metrics.topSkills.map((s) => s.count));
  const maxCollege = Math.max(1, ...metrics.topColleges.map((c) => c.count));

  return (
    <section className="admin-tab-section">
      <div className="admin-section-heading">
        <div>
          <span className="dash-stat-label">LIVE PLATFORM METRICS</span>
          <h2>Analytics &amp; Insights</h2>
          <p>
            Real-time breakdown of student participation, skill supply vs.
            demand, and campus reach.
          </p>
        </div>

        <button
          type="button"
          className="admin-refresh-btn"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? "admin-spin" : ""} />
          Refresh data
        </button>
      </div>

      {loading && !snapshot ? (
        <div className="dash-card admin-skills-message">
          <Loader2 size={26} className="admin-spin" />
          <p>Computing live platform analytics...</p>
        </div>
      ) : (
        <>
          <div className="admin-stats-grid">
            <article className="dash-stat-card admin-stat-card">
              <div className="admin-stat-heading">
                <span className="dash-stat-label">REGISTERED ACCOUNTS</span>
                <div className="admin-stat-icon">
                  <Users size={19} />
                </div>
              </div>
              <strong>{metrics.totalUsers ?? "—"}</strong>
              <small>{metrics.activeStudents} active student profiles</small>
            </article>

            <article className="dash-stat-card admin-stat-card">
              <div className="admin-stat-heading">
                <span className="dash-stat-label">SKILL LISTINGS</span>
                <div className="admin-stat-icon">
                  <BookOpen size={19} />
                </div>
              </div>
              <strong>{metrics.totalSkillListings}</strong>
              <small>Across {metrics.categories.length} categories</small>
            </article>

            <article className="dash-stat-card admin-stat-card">
              <div className="admin-stat-heading">
                <span className="dash-stat-label">STUDY GROUPS</span>
                <div className="admin-stat-icon">
                  <GraduationCap size={19} />
                </div>
              </div>
              <strong>{metrics.groupCount}</strong>
              <small>{metrics.totalGroupMembers} total group memberships</small>
            </article>

            <article className="dash-stat-card admin-stat-card">
              <div className="admin-stat-heading">
                <span className="dash-stat-label">PENDING REVIEWS</span>
                <div className="admin-stat-icon">
                  <ShieldCheck size={19} />
                </div>
              </div>
              <strong>{metrics.pendingVerifications}</strong>
              <small>Awaiting admin verification</small>
            </article>
          </div>

          <div className="admin-analytics-grid">
            {/* TEACH VS LEARN */}
            <article className="dash-card admin-chart-panel">
              <div className="dash-card-head">
                <div>
                  <h3>Supply vs. Demand</h3>
                  <p className="dash-card-sub">
                    Teaching offers vs. learning requests (latest{" "}
                    {metrics.sampledSkillsCount} listings)
                  </p>
                </div>
                <span className="admin-panel-icon">
                  <BarChart3 size={18} />
                </span>
              </div>

              {metrics.sampledSkillsCount === 0 ? (
                <p className="dash-muted-empty">No skill listings recorded yet.</p>
              ) : (
                <div className="admin-split-wrap">
                  <div className="admin-split-bar" aria-hidden="true">
                    <div
                      className="admin-split-teach"
                      style={{ width: `${metrics.teachPct}%` }}
                    />
                    <div
                      className="admin-split-learn"
                      style={{ width: `${metrics.learnPct}%` }}
                    />
                  </div>

                  <div className="admin-split-legend">
                    <div>
                      <span className="admin-dot teach" />
                      <span>
                        Teaching ({metrics.teachCount} · {metrics.teachPct}%)
                      </span>
                    </div>
                    <div>
                      <span className="admin-dot learn" />
                      <span>
                        Learning ({metrics.learnCount} · {metrics.learnPct}%)
                      </span>
                    </div>
                  </div>

                  <div className="admin-prof-row">
                    {metrics.proficiencies.map((p) => (
                      <div className="admin-prof-chip" key={p.label}>
                        <span>{p.label}</span>
                        <strong>{p.count}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>

            {/* CATEGORIES */}
            <article className="dash-card admin-chart-panel">
              <div className="dash-card-head">
                <div>
                  <h3>Category Breakdown</h3>
                  <p className="dash-card-sub">
                    Most active subject domains across skill listings
                  </p>
                </div>
                <span className="admin-panel-icon">
                  <BookOpen size={18} />
                </span>
              </div>

              {metrics.categories.length === 0 ? (
                <p className="dash-muted-empty">No category data available.</p>
              ) : (
                <div className="admin-bars-list">
                  {metrics.categories.map((item) => (
                    <div className="admin-bar-row" key={item.label}>
                      <div className="admin-bar-label">
                        <span>{item.label}</span>
                        <strong>{item.count}</strong>
                      </div>
                      <div className="admin-bar-track">
                        <div
                          className="admin-bar-fill"
                          style={{
                            width: `${Math.round(
                              (item.count / maxCategory) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>

            {/* TOP SKILLS */}
            <article className="dash-card admin-chart-panel">
              <div className="dash-card-head">
                <div>
                  <h3>Top Listed Skills</h3>
                  <p className="dash-card-sub">
                    Most frequently added skills among students
                  </p>
                </div>
                <span className="admin-panel-icon">
                  <GraduationCap size={18} />
                </span>
              </div>

              {metrics.topSkills.length === 0 ? (
                <p className="dash-muted-empty">No skills listed yet.</p>
              ) : (
                <div className="admin-bars-list">
                  {metrics.topSkills.map((item) => (
                    <div className="admin-bar-row" key={item.label}>
                      <div className="admin-bar-label">
                        <span>{item.label}</span>
                        <strong>{item.count}</strong>
                      </div>
                      <div className="admin-bar-track">
                        <div
                          className="admin-bar-fill gold"
                          style={{
                            width: `${Math.round(
                              (item.count / maxSkill) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>

            {/* TOP COLLEGES */}
            <article className="dash-card admin-chart-panel">
              <div className="dash-card-head">
                <div>
                  <h3>Campus Reach</h3>
                  <p className="dash-card-sub">
                    Top colleges represented (sampled from{" "}
                    {metrics.sampledUsersCount} students)
                  </p>
                </div>
                <span className="admin-panel-icon">
                  <Building2 size={18} />
                </span>
              </div>

              {metrics.topColleges.length === 0 ? (
                <p className="dash-muted-empty">
                  No college affiliations added yet.
                </p>
              ) : (
                <div className="admin-bars-list">
                  {metrics.topColleges.map((item) => (
                    <div className="admin-bar-row" key={item.label}>
                      <div className="admin-bar-label">
                        <span>{item.label}</span>
                        <strong>{item.count}</strong>
                      </div>
                      <div className="admin-bar-track">
                        <div
                          className="admin-bar-fill"
                          style={{
                            width: `${Math.round(
                              (item.count / maxCollege) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>
        </>
      )}
    </section>
  );
};

export default AdminAnalyticsTab;
