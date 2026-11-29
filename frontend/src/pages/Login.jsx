
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";

import Atmosphere from "../components/Atmosphere";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import "./Login.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REMEMBER_EMAIL_KEY = "skillswap-remembered-email";

const Login = () => {
  const { isDark, toggleTheme } = useTheme();
  const {
    login,
    logout,
    user,
    loading: authLoading,
    isAuthenticated,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY) || "";

  const [email, setEmail] = useState(savedEmail);
  const [password, setPassword] = useState("");
  const [rememberEmail, setRememberEmail] = useState(Boolean(savedEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Redirect to the originally requested page, or dashboard by default.
  const redirectTo =
    location.state?.from?.pathname || "/dashboard";

  const validateFields = (nextEmail = email, nextPassword = password) => {
    const errors = {};
    const trimmedEmail = nextEmail.trim();

    if (!trimmedEmail) {
      errors.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!nextPassword) {
      errors.password = "Please enter your password.";
    }

    return errors;
  };

  const handleEmailChange = (e) => {
    const value = e.target.value;

    setEmail(value);

    if (serverError) setServerError("");

    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: "" }));
    }
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;

    setPassword(value);

    if (serverError) setServerError("");

    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const errors = validateFields();

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    const normalizedEmail = email.trim().toLowerCase();

    try {
      // Authenticate user and update AuthContext.
      await login(normalizedEmail, password);

      // Remember email if requested.
      if (rememberEmail) {
        localStorage.setItem(
          REMEMBER_EMAIL_KEY,
          normalizedEmail
        );
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      // Navigate after successful authentication.
      navigate(redirectTo, { replace: true });

    } catch (error) {
      const apiMessage = error.response?.data?.message;
      const validationMessage =
        error.response?.data?.errors?.[0]?.message;

      if (validationMessage) {
        setServerError(validationMessage);
      } else if (apiMessage) {
        setServerError(apiMessage);
      } else {
        setServerError(
          "Unable to reach the server. Please try again."
        );
      }

    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={isDark ? "app dark login-page" : "app login-page"}>
      <Atmosphere />

      {/* Background atmosphere */}
      <div className="login-backdrop" aria-hidden="true">
        <div className="login-ambient-glow" />
        <div className="login-orbit login-orbit-one" />
        <div className="login-orbit login-orbit-two" />
      </div>

      {/* TOP BAR */}
      <header className="login-topbar">
        <Link
          to="/"
          className="brand login-brand"
          aria-label="SkillSwap home"
        >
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

      {/* LOGIN SECTION */}
      <section className="login-stage">
        <div className="login-card">

          <div className="login-card-sparkle" aria-hidden="true">
            ✦
          </div>

          <div className="eyebrow login-eyebrow">
            <span className="eyebrow-star">✳</span>
            WELCOME BACK, LEARNER
          </div>

          <h1 className="login-title">
            Pick up where you
            <br />
            <span className="hero-highlight">left off</span>
            <span className="orange-dot">.</span>
          </h1>

          <p className="login-subtitle">
            Sign in to continue swapping skills, earning SkillCoins,
            and learning together.
          </p>

          {/* ALREADY AUTHENTICATED */}
          {!authLoading && isAuthenticated && user ? (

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

                <button
                  type="button"
                  className="primary-button login-submit-btn"
                  onClick={() =>
                    navigate("/dashboard", { replace: true })
                  }
                >
                  Continue to Dashboard <span>↗</span>
                </button>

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

            /* LOGIN FORM */
            <form
              className="login-form"
              onSubmit={handleSubmit}
              noValidate
            >

              {serverError && (
                <div className="login-alert" role="alert">
                  <AlertCircle size={17} />
                  <span>{serverError}</span>
                </div>
              )}

              {/* EMAIL */}
              <div className="login-field">
                <label htmlFor="login-email">
                  Email address
                </label>

                <div
                  className={`login-input-wrap ${
                    fieldErrors.email ? "has-error" : ""
                  }`}
                >
                  <Mail
                    size={17}
                    className="login-input-icon"
                  />

                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@university.edu"
                    value={email}
                    onChange={handleEmailChange}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={
                      fieldErrors.email
                        ? "login-email-error"
                        : undefined
                    }
                    disabled={submitting}
                  />
                </div>

                {fieldErrors.email && (
                  <p
                    className="login-field-error"
                    id="login-email-error"
                  >
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {/* PASSWORD */}
              <div className="login-field">
                <label htmlFor="login-password">
                  Password
                </label>

                <div
                  className={`login-input-wrap ${
                    fieldErrors.password ? "has-error" : ""
                  }`}
                >
                  <Lock
                    size={17}
                    className="login-input-icon"
                  />

                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={handlePasswordChange}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password
                        ? "login-password-error"
                        : undefined
                    }
                    disabled={submitting}
                  />

                  <button
                    type="button"
                    className="login-password-toggle"
                    onClick={() =>
                      setShowPassword((prev) => !prev)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    title={
                      showPassword ? "Hide password" : "Show password"
                    }
                    disabled={submitting}
                  >
                    {showPassword
                      ? <EyeOff size={17} />
                      : <Eye size={17} />
                    }
                  </button>
                </div>

                {fieldErrors.password && (
                  <p
                    className="login-field-error"
                    id="login-password-error"
                  >
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {/* FORM OPTIONS */}
              <div className="login-form-meta">

                <label className="login-remember">
                  <input
                    type="checkbox"
                    checked={rememberEmail}
                    onChange={(e) =>
                      setRememberEmail(e.target.checked)
                    }
                    disabled={submitting}
                  />
                  <span>Remember email</span>
                </label>

                <button
                  type="button"
                  className="login-forgot-btn"
                  onClick={() =>
                    setShowForgotHint((prev) => !prev)
                  }
                >
                  Forgot password?
                </button>

              </div>

              {showForgotHint && (
                <div className="login-hint-box">
                  Password reset isn't enabled yet. Reach out to your
                  SkillSwap admin or create a new learner account below.
                </div>
              )}

              {/* SUBMIT */}
              <button
                type="submit"
                className="primary-button login-submit-btn"
                disabled={submitting || authLoading}
              >
                {submitting ? (
                  <>
                    <Loader2
                      size={17}
                      className="login-spinner"
                    />
                    Signing in...
                  </>
                ) : (
                  <>
                    Log in to SkillSwap <span>↗</span>
                  </>
                )}
              </button>

            </form>
          )}

          {/* FOOTER */}
          <div className="login-card-footer">
            <span>New to SkillSwap?</span>

            <Link
              to="/register"
              className="login-register-link"
            >
              Create your account <span>↗</span>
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

export default Login;
