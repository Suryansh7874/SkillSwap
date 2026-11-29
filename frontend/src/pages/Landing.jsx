import "./Landing.css";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Users,
  Sparkles,
  GraduationCap,
  Search,
  MessageCircle,
  Star,
  Zap,
  ShieldCheck,
} from "lucide-react";

import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";

const Landing = () => {
  const features = [
    {
      icon: <Brain size={24} />,
      title: "Discover Your Skills",
      description:
        "Showcase what you know, explore new interests, and find skills you would love to learn.",
    },
    {
      icon: <Users size={24} />,
      title: "Learn Together",
      description:
        "Connect with fellow students who can teach you something new and learn from you too.",
    },
    {
      icon: <Sparkles size={24} />,
      title: "Grow Every Day",
      description:
        "Build confidence, share knowledge, and turn everyday learning into meaningful progress.",
    },
  ];

  const steps = [
    {
      number: "01",
      icon: <GraduationCap size={23} />,
      title: "Create your profile",
      description:
        "Tell the community what you know and what you want to learn.",
    },
    {
      number: "02",
      icon: <Search size={23} />,
      title: "Find your match",
      description:
        "Discover students whose skills complement your learning goals.",
    },
    {
      number: "03",
      icon: <MessageCircle size={23} />,
      title: "Connect and learn",
      description:
        "Start conversations, exchange knowledge, and grow together.",
    },
  ];

  return (
    <div className="landing-page">
      {/* NAVBAR */}
      <header className="landing-navbar">
        <div className="container navbar-content">
          <Link to="/" className="brand-link">
            <Logo />
          </Link>

          <nav className="landing-nav-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#about">About</a>
          </nav>

          <div className="navbar-actions">
            <ThemeToggle />

            <Link to="/login" className="nav-login">
              Log in
            </Link>

            <Link to="/register" className="btn btn-primary nav-signup">
              Get Started <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* HERO SECTION */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-content">
              <div className="hero-label">
                <Sparkles size={15} />
                <span>Learning is better together</span>
              </div>

              <h1>
                Your Skills.
                <br />
                Your Community.
                <br />
                <span>Your Growth.</span>
              </h1>

              <p className="hero-description">
                What if the person sitting next to you could teach you
                something extraordinary? Discover a community where students
                exchange knowledge, share skills, and grow together.
              </p>

              <div className="hero-actions">
                <Link to="/register" className="btn btn-primary hero-cta">
                  Start Learning <ArrowRight size={19} />
                </Link>

                <a href="#how-it-works" className="btn btn-secondary">
                  Explore How It Works
                </a>
              </div>

              <div className="hero-trust">
                <div className="trust-icon">
                  <Users size={18} />
                </div>
                <p>
                  Learn from students. Teach what you love.
                  <strong> Grow together.</strong>
                </p>
              </div>
            </div>

            {/* HERO VISUAL */}
            <div className="hero-visual">
              <div className="hero-glow" />

              <div className="hero-main-card">
                <div className="hero-card-top">
                  <div>
                    <span className="card-eyebrow">YOUR LEARNING JOURNEY</span>
                    <h3>Make knowledge count.</h3>
                  </div>
                  <div className="hero-sparkle">
                    <Sparkles size={21} />
                  </div>
                </div>

                <div className="learning-illustration">
                  <div className="illustration-circle circle-one">
                    <BookOpen size={30} />
                  </div>
                  <div className="illustration-circle circle-two">
                    <Brain size={30} />
                  </div>
                  <div className="illustration-circle circle-three">
                    <GraduationCap size={30} />
                  </div>

                  <div className="illustration-center">
                    <Users size={36} />
                  </div>
                  <div className="illustration-orbit orbit-one" />
                  <div className="illustration-orbit orbit-two" />
                </div>

                <div className="hero-card-bottom">
                  <div>
                    <span className="card-eyebrow">THE SKILLSWAP WAY</span>
                    <h4>Share. Learn. Repeat.</h4>
                  </div>
                  <div className="hero-card-arrow">
                    <ArrowRight size={19} />
                  </div>
                </div>
              </div>

              <div className="floating-card floating-card-top">
                <div className="floating-icon">
                  <Zap size={19} />
                </div>
                <div>
                  <strong>Learn something new</strong>
                  <span>Every connection counts</span>
                </div>
              </div>

              <div className="floating-card floating-card-bottom">
                <div className="floating-icon yellow-icon">
                  <Star size={19} />
                </div>
                <div>
                  <strong>Share your knowledge</strong>
                  <span>Your skills have value</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section className="features-section" id="features">
          <div className="container">
            <div className="section-intro">
              <span className="section-tag">WHY SKILLSWAP?</span>
              <h2>
                A smarter way to
                <span> learn from each other.</span>
              </h2>
              <p>
                Everyone knows something. Everyone has something to learn.
                SkillSwap brings both sides together.
              </p>
            </div>

            <div className="features-grid">
              {features.map((feature, index) => (
                <article className="feature-card" key={feature.title}>
                  <div className={`feature-icon feature-icon-${index + 1}`}>
                    {feature.icon}
                  </div>

                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>

                  <span className="feature-number">
                    0{index + 1}
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="how-section" id="how-it-works">
          <div className="container">
            <div className="section-intro">
              <span className="section-tag">SIMPLE. SOCIAL. SMART.</span>
              <h2>
                Your journey starts
                <span> with three steps.</span>
              </h2>
              <p>
                Getting started is easy. Find your people and make learning
                a shared experience.
              </p>
            </div>

            <div className="steps-grid">
              {steps.map((step) => (
                <article className="step-card" key={step.number}>
                  <div className="step-top">
                    <div className="step-icon">{step.icon}</div>
                    <span>{step.number}</span>
                  </div>

                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ABOUT / CTA */}
        <section className="about-section" id="about">
          <div className="container">
            <div className="about-card">
              <div className="about-decoration about-decoration-one" />
              <div className="about-decoration about-decoration-two" />

              <div className="about-content">
                <span className="section-tag">THE POWER OF SHARED KNOWLEDGE</span>
                <h2>
                  You don't have to
                  <br />
                  learn alone.
                </h2>
                <p>
                  Join a community where your knowledge can inspire someone
                  and someone else's knowledge can inspire you.
                </p>

                <Link to="/register" className="btn btn-light">
                  Join SkillSwap <ArrowRight size={18} />
                </Link>
              </div>

              <div className="about-illustration">
                <div className="about-illustration-icon">
                  <ShieldCheck size={74} />
                </div>
                <span>Knowledge grows when shared.</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="landing-footer">
        <div className="container footer-content">
          <div className="footer-brand">
            <Logo />
            <p>Learn together. Grow together.</p>
          </div>

          <div className="footer-right">
            <span>Made for students, powered by knowledge.</span>
            <span className="footer-credit">✦</span>
          </div>
        </div>

        <div className="container footer-bottom">
          © {new Date().getFullYear()} SkillSwap. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default Landing;
