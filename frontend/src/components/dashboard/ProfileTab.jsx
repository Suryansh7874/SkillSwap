import { useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  GraduationCap,
  Image,
  Loader2,
  Save,
  User,
} from "lucide-react";
import { updateMyProfile } from "../../services/profileService";

const ProfileTab = ({ user, onProfileUpdated }) => {
  const [form, setForm] = useState({
    name: user?.name || "",
    college: user?.college || "",
    department: user?.department || "",
    bio: user?.bio || "",
    profilePicture: user?.profilePicture || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (field === "profilePicture") setPreviewFailed(false);
    if (error) setError("");
    if (savedNotice) setSavedNotice(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSavedNotice(false);

    const trimmedName = form.name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setError("Name must be between 2 and 50 characters.");
      return;
    }

    const trimmedPic = form.profilePicture.trim();
    if (trimmedPic) {
      try {
        new URL(trimmedPic);
      } catch {
        setError("Profile picture must be a valid URL (or leave blank).");
        return;
      }
    }

    setSaving(true);
    try {
      const updated = await updateMyProfile({
        name: trimmedName,
        college: form.college.trim(),
        department: form.department.trim(),
        bio: form.bio.trim(),
        profilePicture: trimmedPic ? trimmedPic : null,
      });

      onProfileUpdated(updated);
      setSavedNotice(true);
    } catch (err) {
      const apiData = err.response?.data;
      setError(apiData?.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const previewPicture = form.profilePicture.trim();

  return (
    <div className="dash-profile-grid">
      {/* LIVE PREVIEW CARD */}
      <aside className="dash-card dash-preview-card">
        <div className="section-kicker">PUBLIC PREVIEW</div>

        <div className="dash-preview-head">
          {previewPicture && !previewFailed ? (
            <img
              src={previewPicture}
              alt={form.name || "Profile preview"}
              className="dash-avatar dash-avatar-lg"
              onError={() => setPreviewFailed(true)}
            />
          ) : (
            <div className="dash-avatar dash-avatar-lg dash-avatar-fallback">
              {form.name?.trim()?.charAt(0)?.toUpperCase() || "S"}
            </div>
          )}

          <div>
            <h3>{form.name.trim() || "Your Name"}</h3>
            <span className="dash-preview-email">{user?.email}</span>
          </div>
        </div>

        {(form.college.trim() || form.department.trim()) && (
          <div className="dash-preview-meta">
            {form.college.trim() && (
              <span>
                <Building2 size={14} /> {form.college.trim()}
              </span>
            )}
            {form.department.trim() && (
              <span>
                <GraduationCap size={14} /> {form.department.trim()}
              </span>
            )}
          </div>
        )}

        <p className="dash-preview-bio">
          {form.bio.trim() ||
            "Add a short bio so fellow learners know what excites you and how you like to collaborate."}
        </p>
      </aside>

      {/* EDIT FORM */}
      <article className="dash-card">
        <div className="section-kicker">YOUR IDENTITY</div>
        <h3>Edit profile details</h3>
        <p className="dash-card-sub">
          Keep your campus and bio up to date so peers can find the right
          learning match.
        </p>

        <form className="dash-form" onSubmit={handleSubmit} noValidate>
          {error && (
            <div className="login-alert" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {savedNotice && (
            <div className="dash-success-banner" role="status">
              <CheckCircle2 size={16} />
              <span>Profile updated successfully.</span>
            </div>
          )}

          <div className="login-field">
            <label htmlFor="profile-name">Full name</label>
            <div className="login-input-wrap">
              <User size={16} className="login-input-icon" />
              <input
                id="profile-name"
                type="text"
                maxLength={50}
                value={form.name}
                onChange={handleChange("name")}
                disabled={saving}
              />
            </div>
          </div>

          <div className="register-row">
            <div className="login-field">
              <label htmlFor="profile-college">College</label>
              <div className="login-input-wrap">
                <Building2 size={16} className="login-input-icon" />
                <input
                  id="profile-college"
                  type="text"
                  maxLength={100}
                  placeholder="Your college or university"
                  value={form.college}
                  onChange={handleChange("college")}
                  disabled={saving}
                />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="profile-department">Department</label>
              <div className="login-input-wrap">
                <GraduationCap size={16} className="login-input-icon" />
                <input
                  id="profile-department"
                  type="text"
                  maxLength={100}
                  placeholder="e.g. Computer Science"
                  value={form.department}
                  onChange={handleChange("department")}
                  disabled={saving}
                />
              </div>
            </div>
          </div>

          <div className="login-field">
            <label htmlFor="profile-picture">
              Profile picture URL{" "}
              <span className="register-optional">(Optional)</span>
            </label>
            <div className="login-input-wrap">
              <Image size={16} className="login-input-icon" />
              <input
                id="profile-picture"
                type="url"
                placeholder="https://example.com/avatar.jpg"
                value={form.profilePicture}
                onChange={handleChange("profilePicture")}
                disabled={saving}
              />
            </div>
          </div>

          <div className="login-field">
            <div className="dash-bio-label-row">
              <label htmlFor="profile-bio">Bio</label>
              <span className="register-optional">
                {form.bio.length} / 500
              </span>
            </div>
            <textarea
              id="profile-bio"
              className="dash-textarea"
              rows={4}
              maxLength={500}
              placeholder="Tell the community what you love teaching and what you're curious to learn next..."
              value={form.bio}
              onChange={handleChange("bio")}
              disabled={saving}
            />
          </div>

          <button
            type="submit"
            className="primary-button dash-save-btn"
            disabled={saving}
          >
            {saving ? (
              <>
                <Loader2 size={16} className="login-spinner" />
                Saving changes...
              </>
            ) : (
              <>
                <Save size={16} />
                Save profile
              </>
            )}
          </button>
        </form>
      </article>
    </div>
  );
};

export default ProfileTab;
