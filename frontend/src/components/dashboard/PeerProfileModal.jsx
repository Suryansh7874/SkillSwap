import { useEffect, useState } from "react";
import {
  BookOpen,
  Building2,
  GraduationCap,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { getPublicProfile } from "../../services/profileService";

const PeerProfileModal = ({ userId, onClose }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchProfile() {
      try {
        const data = await getPublicProfile(userId);
        if (!cancelled) {
          setProfile(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Unable to load student profile."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProfile();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [userId, onClose]);

  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Student profile"
      onClick={onClose}
    >
      <div className="dash-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="dash-modal-close"
          onClick={onClose}
          aria-label="Close profile"
        >
          <X size={18} />
        </button>

        {loading ? (
          <div className="dash-modal-state">
            <Loader2 size={24} className="login-spinner" />
            <span>Loading learner profile...</span>
          </div>
        ) : error ? (
          <div className="dash-modal-state dash-modal-error">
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
                <div className="section-kicker">COMMUNITY MEMBER</div>
                <h3>{profile.name}</h3>
                {(profile.college || profile.department) && (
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
                  </p>
                )}
              </div>
            </div>

            {profile.bio && <p className="dash-modal-bio">{profile.bio}</p>}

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
                  <p className="dash-muted-empty">No teaching skills listed yet.</p>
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
                  <p className="dash-muted-empty">No learning goals listed yet.</p>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default PeerProfileModal;
