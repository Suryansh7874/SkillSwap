import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";

import Atmosphere from "../components/Atmosphere";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import "./Login.css";
import "./Register.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getPasswordStrength = (password) => {
  if (!password) return { score: 0, label: "" };

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const labels = ["", "Needs work", "Fair", "Good", "Strong"];
  return { score, label: labels[score] };
};

const Register = () => {
  const { isDark, toggleTheme } = useTheme();
  const { register, logout, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    college: "",
    department: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const strength = getPasswordStrength(form.password);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));

    if (serverError) setServerError("");
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validate = () => {
    const errors = {};

    if (form.name.trim().length < 2) {
      errors.name = "Name must contain at least 2 characters.";
    }

    if (!form.email.trim()) {
      errors.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (!form.password) {
      errors.password = "Please create a password.";
    } else if (form.password.length < 8) {
      errors.password = "Password must contain at least 8 characters.";
    }

    if (!form.confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (form.confirmPassword !== form.password) {
      errors.confirmPassword = "Passwords do not match.";
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
     await register(form);
navigate("/dashboard", { replace: true });
    } catch (error) {
      const apiData = error.response?.data;

      if (Array.isArray(apiData?.errors) && apiData.errors.length > 0) {
        const mappedErrors = {};
        apiData.errors.forEach((issue) => {
          if (issue.field && issue.message) {
            mappedErrors[issue.field] = issue.message;
          }
        });
        if (Object.keys(mappedErrors).length > 0) {
          setFieldErrors(mappedErrors);
        } else {
          setServerError(apiData.errors[0].message || apiData.message);
        }
      } else if (apiData?.message) {
        if (error.response?.status === 409) {
          setFieldErrors({ email: apiData.message });
        }
        setServerError(apiData.message);
      } else {
        setServerError("Unable to reach the server. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={isDark ? "app dark login-page" : "app login-page"}>
      <Atmosphere />

      <div className="login-backdrop" aria-hidden="true">
        <div className="login-ambient-glow" />
        <div className="login-orbit login-orbit-one" />
        <div className="login-orbit login-orbit-two" />
      </div>

      {/* MINIMAL TOP BAR */}
      <header className="login-topbar">
        <Link to="/" className="brand login-brand" aria-label="SkillSwap home">
          <span className="brand-icon">S</span>
          Skill<span>Swap</span>
          <span className="brand-dot">.</span>
        </Link>

        <div className="login-topbar-actions">
          <Link to="/" className="login-back-link">
            <ArrowLeft size={15} />
            <span>Back to home</span>
          </Link>

          <button
            type="button"
            className="theme-button"
            onClick={toggleTheme}
            aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
            title={`Switch to ${isDark ? "light" : "dark"} mode`}
          >
            {isDark ? "☀" : "☾"}
          </button>
        </div>
      </header>

      {/* CENTERED ATMOSPHERIC REGISTER CARD */}
      <section className="login-stage">
        <div className="login-card register-card">
          <div className="login-card-sparkle" aria-hidden="true">
            ✦
          </div>

          <div className="eyebrow login-eyebrow">
            <span className="eyebrow-star">✳</span>
            START YOUR JOURNEY
          </div>

          <h1 className="login-title">
            Your skills are
            <br />
            <span className="hero-highlight">worth sharing</span>
            <span className="orange-dot">.</span>
          </h1>

          <p className="login-subtitle">
            Create your SkillSwap account to teach what you know, learn what
            sparks curiosity, and grow together.
          </p>

          {!authLoading && user ? (
            <div className="login-authenticated-box">
              <div className="login-user-badge">
                <span className="login-user-avatar">
                  {user.name?.charAt(0)?.toUpperCase() || "S"}
                </span>
                <div>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
              </div>

              <p className="login-authenticated-note">
                You are already signed in to your SkillSwap account.
              </p>

              <div className="login-authenticated-actions">
                <Link to="/" className="primary-button login-submit-btn">
                  Continue to SkillSwap <span>↗</span>
                </Link>
                <button
                  type="button"
                  className="secondary-button login-signout-btn"
                  onClick={logout}
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <form className="login-form" onSubmit={handleSubmit} noValidate>
              {serverError && (
                <div className="login-alert" role="alert">
                  <AlertCircle size={17} />
                  <span>{serverError}</span>
                </div>
              )}

              <div className="login-field">
                <label htmlFor="register-name">Full name</label>
                <div
                  className={`login-input-wrap ${
                    fieldErrors.name ? "has-error" : ""
                  }`}
                >
                  <User size={17} className="login-input-icon" />
                  <input
                    id="register-name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="Alex Rivera"
                    value={form.name}
                    onChange={handleChange("name")}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={
                      fieldErrors.name ? "register-name-error" : undefined
                    }
                    disabled={submitting}
                  />
                </div>
                {fieldErrors.name && (
                  <p className="login-field-error" id="register-name-error">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div className="login-field">
                <label htmlFor="register-email">Email address</label>
                <div
                  className={`login-input-wrap ${
                    fieldErrors.email ? "has-error" : ""
                  }`}
                >
                  <Mail size={17} className="login-input-icon" />
                  <input
                    id="register-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@university.edu"
                    value={form.email}
                    onChange={handleChange("email")}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={
                      fieldErrors.email ? "register-email-error" : undefined
                    }
                    disabled={submitting}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="login-field-error" id="register-email-error">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div className="register-row">
                <div className="login-field">
                  <label htmlFor="register-college">
                    College <span className="register-optional">(Optional)</span>
                  </label>
                  <div className="login-input-wrap">
                    <Building2 size={16} className="login-input-icon" />
                    <input
                      id="register-college"
                      type="text"
                      name="college"
                      autoComplete="organization"
                      placeholder="Your campus"
                      value={form.college}
                      onChange={handleChange("college")}
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="login-field">
                  <label htmlFor="register-department">
                    Department <span className="register-optional">(Optional)</span>
                  </label>
                  <div className="login-input-wrap">
                    <GraduationCap size={16} className="login-input-icon" />
                    <input
                      id="register-department"
                      type="text"
                      name="department"
                      placeholder="e.g. Design, CS"
                      value={form.department}
                      onChange={handleChange("department")}
                      disabled={submitting}
                    />
                  </div>
                </div>
              </div>

              <div className="login-field">
                <label htmlFor="register-password">Password</label>
                <div
                  className={`login-input-wrap ${
                    fieldErrors.password ? "has-error" : ""
                  }`}
                >
                  <Lock size={17} className="login-input-icon" />
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={form.password}
                    onChange={handleChange("password")}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password
                        ? "register-password-error"
                        : "register-password-hint"
                    }
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="login-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                    disabled={submitting}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>

                {form.password && (
                  <div className="password-strength" id="register-password-hint">
                    <div className="password-strength-bars" aria-hidden="true">
                      {[1, 2, 3, 4].map((level) => (
                        <span
                          key={level}
                          className={`strength-bar ${
                            strength.score >= level
                              ? `level-${strength.score}`
                              : ""
                          }`}
                        />
                      ))}
                    </div>
                    <span className="password-strength-label">
                      {strength.label}
                    </span>
                  </div>
                )}

                {fieldErrors.password && (
                  <p className="login-field-error" id="register-password-error">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="login-field">
                <label htmlFor="register-confirm-password">
                  Confirm password
                </label>
                <div
                  className={`login-input-wrap ${
                    fieldErrors.confirmPassword ? "has-error" : ""
                  }`}
                >
                  <ShieldCheck size={17} className="login-input-icon" />
                  <input
                    id="register-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={handleChange("confirmPassword")}
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    aria-describedby={
                      fieldErrors.confirmPassword
                        ? "register-confirm-error"
                        : undefined
                    }
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="login-password-toggle"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    title={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    disabled={submitting}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="login-field-error" id="register-confirm-error">
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="primary-button login-submit-btn"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="login-spinner" />
                    Creating your account...
                  </>
                ) : (
                  <>
                    Create SkillSwap account <span>↗</span>
                  </>
                )}
              </button>
            </form>
          )}

          <div className="login-card-footer">
            <span>Already have an account?</span>
            <Link to="/login" className="login-register-link">
              Log in <span>↗</span>
            </Link>
          </div>
        </div>

        <div className="hero-note login-bottom-note">
          <span>✦</span>
          GIVE KNOWLEDGE · GAIN POSSIBILITIES
        </div>
      </section>
    </main>
  );
};

export default Register;
