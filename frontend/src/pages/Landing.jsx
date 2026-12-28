
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";

import {
  FaLock,
  FaShieldAlt,
  FaEnvelope,
  FaFolderOpen,
  FaArrowRight,
  FaCheckCircle,
  FaCode,
  FaServer,
  FaBolt,
  FaUserShield,
  FaCloud,
  FaChartLine,
  FaKey,
  FaPhone,
} from "react-icons/fa";

import "../styles/landing.css";
import DeveloperTeam from "../components/DeveloperTeam";

// =========================================================
// ANIMATION SETTINGS
// =========================================================

const smoothEase = [0.22, 1, 0.36, 1];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 35,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: smoothEase,
    },
  },
};

// =========================================================
// REUSABLE SCROLL REVEAL
// =========================================================

function Reveal({ children, className = "", delay = 0 }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 35 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.7,
        delay,
        ease: smoothEase,
      }}
    >
      {children}
    </motion.div>
  );
}

// =========================================================
// LANDING PAGE
// =========================================================

export default function Landing() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const goRegister = () => navigate("/register");
  const goLogin = () => navigate("/login");

  return (
    <motion.div
      className="landing-page"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      <div className="bg-grid" />
      <div className="glow glow-one" />
      <div className="glow glow-two" />
      <div className="glow glow-three" />

      {/* NAVBAR */}
      <motion.nav
        className="landing-navbar"
        initial={reduceMotion ? false : { opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: smoothEase }}
      >
        <motion.div
          className="landing-logo"
          onClick={() => navigate("/")}
          whileHover={reduceMotion ? undefined : { scale: 1.05 }}
          whileTap={reduceMotion ? undefined : { scale: 0.96 }}
        >
          <span className="logo-lock">🔐</span>
          <span>CipherCore</span>
        </motion.div>

        <div className="landing-nav-links">
          <a href="#features">Features</a>
          <a href="#security">Security</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#about">About</a>
          <a href="#help">Help</a>

          <button className="nav-login" onClick={goLogin}>
            Login
          </button>

          <motion.button
            className="nav-register"
            onClick={goRegister}
            whileHover={reduceMotion ? undefined : { scale: 1.05 }}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          >
            Get Started
          </motion.button>
        </div>
      </motion.nav>

      {/* HERO */}
      <section className="hero-section show">
        <motion.div
          className="hero-content"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div className="security-badge" variants={itemVariants}>
            <span className="live-dot" />
            SECURE FILE PROTECTION
          </motion.div>

          <motion.h1 variants={itemVariants}>
            Protect your files.
            <br />
            <span>Protect your identity.</span>
          </motion.h1>

          <motion.p className="hero-description" variants={itemVariants}>
            CipherCore is a modern security suite for encrypting,
            protecting and managing sensitive files with authentication,
            secure storage and security monitoring.
          </motion.p>

          <motion.div className="hero-buttons" variants={itemVariants}>
            <motion.button
              className="hero-primary"
              onClick={goRegister}
              whileHover={reduceMotion ? undefined : { scale: 1.05 }}
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            >
              Get Started <FaArrowRight />
            </motion.button>

            <motion.button
              className="hero-secondary"
              onClick={goLogin}
              whileHover={reduceMotion ? undefined : { scale: 1.05 }}
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            >
              Sign In
            </motion.button>
          </motion.div>

          <motion.div className="hero-trust" variants={itemVariants}>
            <div><FaCheckCircle /> AES-based Encryption</div>
            <div><FaCheckCircle /> Email OTP</div>
            <div><FaCheckCircle /> Secure Vault</div>
          </motion.div>
        </motion.div>

        {/* HERO VISUAL */}
        <motion.div
          className="hero-visual"
          initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.3, ease: smoothEase }}
        >
          <div className="visual-halo halo-one" />
          <div className="visual-halo halo-two" />
          <div className="security-orbit orbit-one" />
          <div className="security-orbit orbit-two" />

          <motion.div
            className="security-core"
            animate={reduceMotion ? undefined : { y: [0, -12, 0] }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <div className="core-ring" />
            <div className="core-inner">
              <FaShieldAlt />
              <span>SECURE</span>
            </div>
          </motion.div>

          <motion.div
            className="floating-card card-encryption"
            animate={reduceMotion ? undefined : { y: [0, -9, 0] }}
            transition={{ duration: 3.5, repeat: Infinity }}
          >
            <span className="floating-icon"><FaLock /></span>
            <div>
              <strong>ENCRYPTED</strong>
              <small>File protection active</small>
            </div>
            <span className="mini-check">✓</span>
          </motion.div>

          <motion.div
            className="floating-card card-otp"
            animate={reduceMotion ? undefined : { y: [0, 9, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
          >
            <span className="floating-icon"><FaEnvelope /></span>
            <div>
              <strong>OTP VERIFIED</strong>
              <small>Identity protected</small>
            </div>
            <span className="mini-check">✓</span>
          </motion.div>

          <motion.div
            className="floating-card card-vault"
            animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 3.8, repeat: Infinity }}
          >
            <span className="floating-icon"><FaFolderOpen /></span>
            <div>
              <strong>SECURE VAULT</strong>
              <small>Protected files</small>
            </div>
            <span className="mini-check">✓</span>
          </motion.div>

          <div className="orbit-dot dot-one" />
          <div className="orbit-dot dot-two" />
          <div className="orbit-dot dot-three" />
        </motion.div>
      </section>

      {/* TRUST STRIP */}
      <Reveal>
        <section className="trust-strip">
          <div><FaShieldAlt /> Multi-layer protection</div>
          <div><FaKey /> Protected authentication</div>
          <div><FaCloud /> Secure file management</div>
          <div><FaChartLine /> Activity visibility</div>
        </section>
      </Reveal>

      {/* FEATURES */}
      <section className="features-section" id="features">
        <Reveal>
          <div className="section-heading">
            <span>SECURITY FEATURES</span>
            <h2>Everything you need to protect sensitive files.</h2>
            <p>
              One platform that brings encryption, verification, storage
              and security visibility together.
            </p>
          </div>
        </Reveal>

        <motion.div
          className="feature-grid"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
        >
          <FeatureCard
            icon={<FaLock />}
            title="File Encryption"
            text="Protect sensitive files before storing or managing them inside the security suite."
          />

          <FeatureCard
            icon={<FaEnvelope />}
            title="Email OTP"
            text="Add an additional identity verification step for important security operations."
          />

          <FeatureCard
            icon={<FaFolderOpen />}
            title="Secure Vault"
            text="Keep protected files organized in a dedicated vault with controlled access."
          />

          <FeatureCard
            icon={<FaUserShield />}
            title="Account Security"
            text="Monitor account activity, devices, login history and important security events."
          />

          <FeatureCard
            icon={<FaServer />}
            title="Secure Architecture"
            text="Separate frontend, backend and database layers for a clean application structure."
          />

          <FeatureCard
            icon={<FaCode />}
            title="Modern Technology"
            text="Built with React, Flask, database services and REST APIs for a responsive experience."
          />
        </motion.div>
      </section>

      {/* PRODUCT PREVIEW */}
      <section className="product-section">
        <Reveal className="product-copy">
          <span className="eyebrow">SECURITY DASHBOARD</span>
          <h2>See your security status at a glance.</h2>

          <p>
            Keep encryption activity, protected files and account security
            information organized in one clean dashboard.
          </p>

          <div className="product-points">
            <div><FaCheckCircle /> Clear security overview</div>
            <div><FaCheckCircle /> Recent activity visibility</div>
            <div><FaCheckCircle /> Vault and file management</div>
            <div><FaCheckCircle /> Device and login awareness</div>
          </div>

          <motion.button
            className="outline-action"
            onClick={goRegister}
            whileHover={reduceMotion ? undefined : { scale: 1.04 }}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          >
            Explore CipherCore <FaArrowRight />
          </motion.button>
        </Reveal>

        <Reveal className="dashboard-mockup" delay={0.15}>
          <div className="mockup-top">
            <div className="mockup-dots"><i /><i /><i /></div>
            <span>ciphercore / dashboard</span>
            <b>● Secure</b>
          </div>

          <div className="mockup-body">
            <aside>
              <div className="mock-logo">🔐</div>
              <div className="mock-side active">Overview</div>
              <div className="mock-side">Encrypt</div>
              <div className="mock-side">Vault</div>
              <div className="mock-side">Activity</div>
              <div className="mock-side">Settings</div>
            </aside>

            <div className="mock-main">
              <div className="mock-heading">
                <div>
                  <small>WELCOME BACK</small>
                  <h3>Security Overview</h3>
                </div>
                <span className="mock-status">Protected</span>
              </div>

              <div className="mock-stats">
                <div>
                  <small>Protected Files</small>
                  <strong>128</strong>
                  <em>+12%</em>
                </div>
                <div>
                  <small>Encrypted Data</small>
                  <strong>4.8 GB</strong>
                  <em>Secure</em>
                </div>
                <div>
                  <small>Security Score</small>
                  <strong>98%</strong>
                  <em>Excellent</em>
                </div>
              </div>

              <div className="mock-lower">
                <div className="mock-chart">
                  <div className="mock-card-title">Activity</div>
                  <div className="bars">
                    <i style={{ height: "38%" }} />
                    <i style={{ height: "62%" }} />
                    <i style={{ height: "48%" }} />
                    <i style={{ height: "82%" }} />
                    <i style={{ height: "58%" }} />
                    <i style={{ height: "92%" }} />
                    <i style={{ height: "70%" }} />
                    <i style={{ height: "100%" }} />
                  </div>
                </div>

                <div className="mock-security">
                  <div className="mock-card-title">Protection</div>
                  <div className="score-ring"><span>98%</span></div>
                  <small>System protected</small>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* SECURITY */}
      <section className="security-section" id="security">
        <Reveal>
          <div className="security-panel">
            <motion.div
              className="security-panel-orb"
              animate={reduceMotion ? undefined : { scale: [1, 1.12, 1] }}
              transition={{ duration: 5, repeat: Infinity }}
            />

            <div className="security-panel-icon"><FaShieldAlt /></div>

            <div>
              <span className="eyebrow">BUILT FOR SECURITY</span>
              <h2>Protection designed into every step.</h2>
              <p>
                CipherCore combines encryption, identity verification,
                secure storage and activity visibility to create a
                security-focused file management experience.
              </p>
            </div>

            <div className="security-badges">
              <span><FaLock /> Encryption</span>
              <span><FaEnvelope /> OTP</span>
              <span><FaFolderOpen /> Vault</span>
              <span><FaBolt /> Monitoring</span>
            </div>
          </div>
        </Reveal>
      </section>

      {/* HOW IT WORKS */}
      <section className="steps-section" id="how-it-works">
        <Reveal>
          <div className="section-heading">
            <span>SIMPLE WORKFLOW</span>
            <h2>Secure your files in a few steps.</h2>
            <p>
              A straightforward workflow from account creation to protected storage.
            </p>
          </div>
        </Reveal>

        <motion.div
          className="steps-grid"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
        >
          <Step
            number="01"
            icon={<FaUserShield />}
            title="Create Account"
            text="Register your account and verify your email identity."
          />

          <Step
            number="02"
            icon={<FaKey />}
            title="Verify Access"
            text="Use secure authentication and OTP verification when required."
          />

          <Step
            number="03"
            icon={<FaLock />}
            title="Protect Files"
            text="Encrypt sensitive files before storing or managing them."
          />

          <Step
            number="04"
            icon={<FaFolderOpen />}
            title="Manage Securely"
            text="Access your protected vault and review security activity."
          />
        </motion.div>
      </section>

      {/* ABOUT */}
      <section className="about-section" id="about">
        <Reveal>
          <div className="about-card">
            <div className="about-icon"><FaShieldAlt /></div>

            <div>
              <span>ABOUT CIPHERCORE</span>
              <h2>Security that stays with you.</h2>
              <p>
                CipherCore brings encryption, OTP verification, secure
                storage, device awareness and activity tracking together
                in one modern security platform.
              </p>
            </div>

            <motion.button
              className="about-button"
              onClick={goRegister}
              whileHover={reduceMotion ? undefined : { scale: 1.05 }}
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            >
              Get Started <FaArrowRight />
            </motion.button>
          </div>
        </Reveal>
      </section>

      {/* CTA */}
      <Reveal>
        <section className="cta-section">
          <div className="cta-glow" />
          <span className="eyebrow">READY TO PROTECT YOUR DATA?</span>
          <h2>Take control of your sensitive files.</h2>
          <p>Start using CipherCore and build a stronger security workflow.</p>

          <motion.button
            className="cta-button"
            onClick={goRegister}
            whileHover={reduceMotion ? undefined : { scale: 1.06 }}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          >
            Create Secure Account <FaArrowRight />
          </motion.button>
        </section>
      </Reveal>

      {/* HELP & SUPPORT */}
      <section className="help-section" id="help">
        <Reveal>
          <div className="help-card">
            <motion.div
              className="help-icon"
              animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <FaEnvelope />
            </motion.div>

            <span className="eyebrow">HELP & SUPPORT</span>

            <h2>Need assistance with CipherCore?</h2>

            <p>
              Have questions or facing an issue?
              Contact our support team. We're here to help.
            </p>

            <a
              href="mailto:ciphercore2027@gmail.com?subject=CipherCore%20Support"
              className="help-email-button"
            >
              <FaEnvelope /> Contact Support
            </a>

            <p className="help-email">
              <FaEnvelope /> ciphercore2027@gmail.com
            </p>

            <div className="help-phone-details">
              <div className="help-phone-item">
                <FaPhone />
                <a href="tel:+917483540915">+91 7483540915</a>
              </div>

              <div className="help-phone-item">
                <FaPhone />
                <a href="tel:+917204200102">+91 7204200102</a>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* DEVELOPER TEAM WITH PHOTOS */}
      <DeveloperTeam />

      {/* FOOTER */}
      <Reveal>
        <footer className="landing-footer">
          <div className="footer-brand">
            <span>🔐</span> CipherCore
          </div>

          <span>Secure. Private. Protected.</span>
          <span>© 2026 CipherCore</span>
        </footer>
      </Reveal>
    </motion.div>
  );
}

// =========================================================
// FEATURE CARD
// =========================================================

function FeatureCard({ icon, title, text }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="feature-card"
      variants={itemVariants}
      whileHover={
        reduceMotion
          ? undefined
          : {
              y: -9,
              scale: 1.02,
              transition: { duration: 0.25 },
            }
      }
    >
      <div className="feature-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      <div className="feature-line" />
      <FaArrowRight className="feature-arrow" />
    </motion.div>
  );
}

// =========================================================
// STEP CARD
// =========================================================

function Step({ number, icon, title, text }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="step-card"
      variants={itemVariants}
      whileHover={
        reduceMotion
          ? undefined
          : {
              y: -8,
              transition: { duration: 0.25 },
            }
      }
    >
      <div className="step-number">{number}</div>
      <div className="step-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="step-connector" />
    </motion.div>
  );
}
