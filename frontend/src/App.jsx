
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";

import "./App.css";

import Atmosphere from "./components/Atmosphere";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider, useTheme } from "./context/ThemeContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";

const features = [
  {
    id: "01",
    icon: "🌳",
    eyebrow: "GROW BEYOND YOUR LIMITS",
    title: "Every skill has a story.",
    highlight: "Build yours.",
    name: "Dynamic Skill Tree",
    description:
      "Turn your learning journey into a living map. Discover your strengths, track your progress and uncover the skills waiting for you next.",
    tags: ["Your growth map", "Learning milestones", "Skill discovery"],
    visual: "tree",
  },
  {
    id: "02",
    icon: "🪙",
    eyebrow: "KNOWLEDGE IS YOUR CURRENCY",
    title: "Teach something.",
    highlight: "Earn something.",
    name: "SkillCoin Economy",
    description:
      "Your knowledge is valuable. Share your expertise, earn SkillCoins and use them to explore skills from other learners.",
    tags: ["Earn through teaching", "Exchange knowledge", "Unlock learning"],
    visual: "coin",
  },
  {
    id: "03",
    icon: "💬",
    eyebrow: "BETTER TOGETHER",
    title: "Learning is better",
    highlight: "when shared.",
    name: "Collaborative Learning Rooms",
    description:
      "Make every learning partnership count with shared notes, task lists, schedules and a dedicated space to learn together.",
    tags: ["Shared notes", "Session planning", "Team progress"],
    visual: "room",
  },
  {
    id: "04",
    icon: "🏆",
    eyebrow: "LET YOUR WORK SPEAK",
    title: "Don't just claim it.",
    highlight: "Show your skills.",
    name: "TrustScore",
    description:
      "Build a meaningful reputation through peer feedback, completed sessions, consistent teaching and practical skill demonstrations.",
    tags: ["Peer feedback", "Skill verification", "Credibility"],
    visual: "trust",
  },
];

const categories = [
  { icon: "💻", name: "Technology", desc: "Coding, web development, AI" },
  { icon: "🎨", name: "Design", desc: "UI/UX, graphics, illustration" },
  { icon: "📊", name: "Data & Analytics", desc: "Python, data science, Excel" },
  { icon: "🎬", name: "Creative Skills", desc: "Editing, photography, art" },
  { icon: "🗣️", name: "Communication", desc: "Languages, speaking, writing" },
  { icon: "🚀", name: "Business", desc: "Marketing, startups, leadership" },
];

function getDashboardPath(user) {
  const role = user?.role?.toUpperCase();

  if (role === "ADMIN") return "/admin";
  if (role === "STUDENT") return "/dashboard";

  return "/";
}

// ========================================
// HOME PAGE
// ========================================

function HomePage() {
  const { isDark, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();

  const navigate = useNavigate();

  const [active, setActive] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;

    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % features.length);
    }, 5500);

    return () => clearInterval(timer);
  }, [paused]);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
    });

    setMenuOpen(false);
  };

  const changeSlide = (index) => {
    setActive((index + features.length) % features.length);
  };

  const openDashboard = () => {
    navigate(getDashboardPath(user));
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <main className={isDark ? "app dark" : "app"}>
      <Atmosphere />

      {/* ANNOUNCEMENT */}
      <div className="announcement">
        <span className="announcement-sparkle">✦</span>
        A new way to learn is taking shape.
        <span className="announcement-sparkle">✦</span>
      </div>

      {/* NAVBAR */}
      <nav className="navbar">
        <div className="brand" onClick={() => scrollTo("home")}>
          <span className="brand-icon">S</span>
          Skill<span>Swap</span><span className="brand-dot">.</span>
        </div>

        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <div className={`nav-links ${menuOpen ? "show" : ""}`}>
          <button onClick={() => scrollTo("home")}>Home</button>
          <button onClick={() => scrollTo("features")}>Our universe</button>
          <button onClick={() => scrollTo("explore")}>Explore skills</button>
          <button onClick={() => scrollTo("how")}>The journey</button>

          {!isAuthenticated && (
            <Link
              to="/login"
              className="mobile-login-link"
              onClick={() => setMenuOpen(false)}
            >
              Log in
            </Link>
          )}
        </div>

        <div className="nav-actions">
          <button
            className="theme-button"
            onClick={toggleTheme}
            aria-label="Switch color theme"
            title="Switch theme"
          >
            {isDark ? "☀" : "☾"}
          </button>

          {isAuthenticated ? (
            <>
              <span className="nav-user-pill" title={user?.email}>
                {user?.name?.split(" ")[0] || "Learner"}
              </span>

              <button className="login-button" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <Link to="/login" className="login-button">
              Log in
            </Link>
          )}

          <button className="nav-cta" onClick={() =>
            isAuthenticated ? openDashboard() : navigate("/register")
          }>
            {isAuthenticated ? "Open dashboard" : "Join the journey"}{" "}
            <span>↗</span>
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero-background-text">KNOWLEDGE</div>

        <div className="hero-content">
          <div className="eyebrow">
            <span className="eyebrow-star">✳</span>
            A COMMUNITY WHERE KNOWLEDGE FLOWS
          </div>

          <h1>
            Your skills are
            <br />
            <span className="hero-highlight">someone's</span>
            <br />
            missing piece<span className="orange-dot">.</span>
          </h1>

          <p className="hero-description">
            You know something. Someone wants to learn it.
            And somewhere, there's a person who knows exactly
            what you've been searching for.
            <strong> That's where SkillSwap begins.</strong>
          </p>

          <div className="hero-buttons">
            <button
              className="primary-button"
              onClick={() =>
                isAuthenticated ? openDashboard() : navigate("/register")
              }
            >
              Find your learning partner <span>↗</span>
            </button>

            <button
              className="secondary-button"
              onClick={() => scrollTo("how")}
            >
              Discover the idea <span>↓</span>
            </button>
          </div>

          <div className="hero-note">
            <span>✦</span>
            NO CLASSROOM WALLS. NO KNOWLEDGE LIMITS.
          </div>
        </div>

        {/* HERO VISUAL */}
        <div className="hero-visual">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-orbit orbit-three" />

          <div className="hero-center">
            <div className="center-glow" />
            <span className="center-symbol">⇄</span>
            <span className="center-label">SKILL</span>
            <span className="center-label center-label-two">
              EXCHANGE
            </span>
          </div>

          <div className="floating-person person-one">
            <span>👩🏻‍💻</span>
            <small>THE CREATOR</small>
          </div>

          <div className="floating-person person-two">
            <span>👨🏽‍🎨</span>
            <small>THE EXPLORER</small>
          </div>

          <div className="floating-orb orb-one">✦</div>
          <div className="floating-orb orb-two">✳</div>
          <div className="floating-orb orb-three">🪙</div>

          <div className="floating-label label-one">
            <span>💡</span> Share what you know
          </div>

          <div className="floating-label label-two">
            <span>🌱</span> Discover what you don't
          </div>
        </div>

        <div className="hero-bottom">
          <span>GIVE KNOWLEDGE</span>
          <span className="bottom-line" />
          <span>GAIN POSSIBILITIES</span>
          <span className="scroll-hint">SCROLL TO EXPLORE ↓</span>
        </div>
      </section>

      {/* MANIFESTO */}
      <section className="manifesto">
        <span className="manifesto-symbol">✳</span>

        <div>
          <div className="section-kicker">
            A DIFFERENT KIND OF CLASSROOM
          </div>

          <h2>
            The world doesn't need more people
            <br />
            keeping knowledge to themselves.
            <br />
            It needs more people <span>sharing it.</span>
          </h2>
        </div>

        <span className="manifesto-decoration">✦</span>
      </section>

      {/* FEATURE SLIDESHOW */}
      <section className="features-section" id="features">
        <div className="section-heading">
          <div>
            <div className="section-kicker">
              EXPLORE THE SKILLSWAP UNIVERSE
            </div>

            <h2>
              Four ideas.
              <br />
              <span>One learning revolution.</span>
            </h2>
          </div>

          <div className="slide-controls">
            <button
              onClick={() => changeSlide(active - 1)}
              aria-label="Previous feature"
            >
              ←
            </button>

            <button
              onClick={() => changeSlide(active + 1)}
              aria-label="Next feature"
            >
              →
            </button>
          </div>
        </div>

        <div
          className="feature-showcase"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setPaused(false);
            }
          }}
        >
          <div className="feature-side">
            <span className="feature-side-label">THE EXPERIENCE</span>

            {features.map((feature, i) => (
              <button
                key={feature.id}
                className={
                  active === i ? "feature-tab active" : "feature-tab"
                }
                onClick={() => changeSlide(i)}
              >
                <span className="tab-number">{feature.id}</span>
                <span className="tab-name">{feature.name}</span>
                <span className="tab-arrow">↗</span>
              </button>
            ))}

            <div className="slide-progress">
              <span>EXPLORE FEATURES</span>

              <div className="slide-progress-track">
                <div
                  className="slide-progress-fill"
                  key={active}
                  style={{
                    width: `${((active + 1) / features.length) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="feature-display" key={active}>
            <div className={`feature-art art-${features[active].visual}`}>
              <div className="art-background-circle" />
              <div className="art-decoration art-decoration-one">✦</div>
              <div className="art-decoration art-decoration-two">✳</div>

              {active === 0 && (
                <div className="tree-art">
                  <div className="tree-trunk">🌳</div>
                  <span className="tree-node node-a">💻</span>
                  <span className="tree-node node-b">🎨</span>
                  <span className="tree-node node-c">🧠</span>
                  <span className="tree-node node-d">🚀</span>
                  <div className="tree-line line-a" />
                  <div className="tree-line line-b" />
                  <div className="tree-line line-c" />
                  <div className="art-caption">GROW YOUR WAY</div>
                </div>
              )}

              {active === 1 && (
                <div className="coin-art">
                  <div className="coin-ring ring-a" />
                  <div className="coin-ring ring-b" />
                  <div className="big-coin">S</div>
                  <span className="coin-float coin-a">✦</span>
                  <span className="coin-float coin-b">🪙</span>
                  <span className="coin-float coin-c">+</span>
                  <div className="art-caption">
                    KNOWLEDGE HAS VALUE
                  </div>
                </div>
              )}

              {active === 2 && (
                <div className="room-art">
                  <div className="room-window">
                    <div className="room-topbar">
                      <i />
                      <i />
                      <i />
                      <span>LEARNING ROOM</span>
                    </div>

                    <div className="room-people">
                      <span>👩🏻‍💻</span>
                      <span>👨🏽‍🎨</span>
                    </div>

                    <div className="room-chat">
                      <span>Let's figure this out!</span>
                      <span>Absolutely ✨</span>
                    </div>

                    <div className="room-task">
                      <span>✓</span> Learning goals
                    </div>
                  </div>

                  <div className="art-caption">
                    IDEAS COME TOGETHER
                  </div>
                </div>
              )}

              {active === 3 && (
                <div className="trust-art">
                  <div className="trust-circle">
                    <span>✦</span>
                    <strong>TRUST</strong>
                    <small>BUILT THROUGH ACTION</small>
                  </div>

                  <span className="trust-badge badge-a">🏆</span>
                  <span className="trust-badge badge-b">✓</span>
                  <span className="trust-badge badge-c">✧</span>

                  <div className="art-caption">
                    LET YOUR WORK SPEAK
                  </div>
                </div>
              )}
            </div>

            <div className="feature-copy">
              <div className="feature-copy-top">
                <span className="feature-icon">
                  {features[active].icon}
                </span>

                <span>{features[active].eyebrow}</span>
              </div>

              <h3>
                {features[active].title}
                <br />
                <span>{features[active].highlight}</span>
              </h3>

              <h4>{features[active].name}</h4>
              <p>{features[active].description}</p>

              <div className="feature-tags">
                {features[active].tags.map((tag) => (
                  <span key={tag}>✦ {tag}</span>
                ))}
              </div>

              <div className="feature-bottom">
                <div className="slider-dots">
                  {features.map((feature, i) => (
                    <button
                      key={feature.id}
                      aria-label={`Show ${feature.name}`}
                      className={active === i ? "active" : ""}
                      onClick={() => changeSlide(i)}
                    />
                  ))}
                </div>

                <span>{features[active].id} / 04</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="how-section" id="how">
        <div className="how-heading">
          <div className="section-kicker">SIMPLE AS IT SHOULD BE</div>

          <h2>
            A little sharing.
            <br />
            <span>A lot of growing.</span>
          </h2>

          <p>
            Your journey starts with something you already know.
          </p>
        </div>

        <div className="journey-line">
          <div className="journey-step">
            <span className="journey-number">01</span>
            <div className="journey-illustration">🧑🏻‍💻</div>
            <h3>Bring your knowledge</h3>
            <p>
              Show the world what you can teach and what you want to discover.
            </p>
            <span className="journey-arrow">→</span>
          </div>

          <div className="journey-step">
            <span className="journey-number">02</span>
            <div className="journey-illustration">🤝</div>
            <h3>Find your connection</h3>
            <p>
              Meet learners whose knowledge complements your own.
            </p>
            <span className="journey-arrow">→</span>
          </div>

          <div className="journey-step">
            <span className="journey-number">03</span>
            <div className="journey-illustration">🚀</div>
            <h3>Exchange and evolve</h3>
            <p>
              Teach, learn, earn SkillCoins and keep growing together.
            </p>
          </div>
        </div>
      </section>

      {/* SKILL DISCOVERY */}
      <section className="explore-section" id="explore">
        <div className="section-heading">
          <div>
            <div className="section-kicker">
              THERE'S ALWAYS SOMETHING NEW
            </div>

            <h2>
              What sparks
              <br />
              <span>your curiosity?</span>
            </h2>
          </div>

          <p>
            Your next favourite skill might be something
            you haven't even thought about yet.
          </p>
        </div>

        <div className="category-grid">
          {categories.map((category, i) => (
            <div className="category-card" key={category.name}>
              <div className={`category-icon category-${i}`}>
                {category.icon}
              </div>

              <h3>{category.name}</h3>
              <p>{category.desc}</p>
              <span className="category-arrow">↗</span>
            </div>
          ))}
        </div>
      </section>

      {/* COMMUNITY */}
      <section className="community-section">
        <div className="community-visual">
          <div className="community-orbit orbit-a" />
          <div className="community-orbit orbit-b" />

          <div className="community-person community-a">👩🏻‍🎓</div>
          <div className="community-person community-b">👨🏽‍💻</div>
          <div className="community-person community-c">👩🏾‍🎨</div>
          <div className="community-person community-d">👨🏻‍🎓</div>

          <div className="community-chat chat-a">
            Let's build something! ✨
          </div>

          <div className="community-chat chat-b">
            I can teach you that!
          </div>

          <span className="community-spark">✳</span>
        </div>

        <div className="community-copy">
          <div className="section-kicker">
            NOT JUST A PLATFORM. A COMMUNITY.
          </div>

          <h2>
            Different minds.
            <br />
            <span>Shared possibilities.</span>
          </h2>

          <p>
            Imagine a place where a beginner can teach a pro something
            new, where a designer learns from a coder, and where
            everyone has something worth sharing.
          </p>

          <button
            className="primary-button"
            onClick={() =>
              isAuthenticated ? openDashboard() : navigate("/register")
            }
          >
            Be part of the change ↗
          </button>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="join-section" id="join">
        <div className="join-stars">✦ ✧ ✳ ✦</div>
        <div className="join-decoration decoration-one">🪙</div>
        <div className="join-decoration decoration-two">✳</div>

        <div className="join-content">
          <span className="join-label">
            THE NEXT GREAT THING YOU LEARN STARTS HERE
          </span>

          <h2>
            Don't let your
            <br />
            knowledge stop
            <br />
            <span>with you.</span>
          </h2>

          <p>
            Share what you know. Discover what you don't. Grow without limits.
          </p>

          <button
            className="join-button"
            onClick={() =>
              isAuthenticated ? openDashboard() : navigate("/register")
            }
          >
            Start your SkillSwap journey <span>↗</span>
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-main">
          <div className="footer-brand">
            <div className="brand">
              <span className="brand-icon">S</span>
              Skill<span>Swap</span><span className="brand-dot">.</span>
            </div>

            <p>
              Knowledge is not meant to be kept. It's meant to be shared.
            </p>
          </div>

          <div className="footer-note">
            BUILT ON CURIOSITY. POWERED BY COMMUNITY. <span>✦</span>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 SkillSwap.</span>
          <span>KEEP LEARNING. KEEP SHARING.</span>

          <button onClick={() => scrollTo("home")}>
            Back to the top ↑
          </button>
        </div>
      </footer>
    </main>
  );
}

// ========================================
// ROLE-BASED PROTECTED ROUTE
// ========================================

function ProtectedRoute({ children, allowedRole }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-loading">
        <p>Preparing your SkillSwap dashboard...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const userRole = user?.role?.toUpperCase();

  if (userRole !== allowedRole) {
    if (userRole === "ADMIN") {
      return <Navigate to="/admin" replace />;
    }

    if (userRole === "STUDENT") {
      return <Navigate to="/dashboard" replace />;
    }

    return <Navigate to="/" replace />;
  }

  return children;
}

// ========================================
// REDIRECT AUTHENTICATED USERS
// ========================================

function AuthRedirect({ children }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-loading">
        <p>Preparing your SkillSwap experience...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getDashboardPath(user)} replace />;
  }

  return children;
}

// ========================================
// APPLICATION ROUTES
// ========================================

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* PUBLIC HOME PAGE */}
            <Route path="/" element={<HomePage />} />

            {/* LOGIN */}
            <Route
              path="/login"
              element={
                <AuthRedirect>
                  <Login />
                </AuthRedirect>
              }
            />

            {/* REGISTER */}
            <Route
              path="/register"
              element={
                <AuthRedirect>
                  <Register />
                </AuthRedirect>
              }
            />

            {/* STUDENT DASHBOARD */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRole="STUDENT">
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            {/* ADMIN DASHBOARD */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRole="ADMIN">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* FALLBACK */}
            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
