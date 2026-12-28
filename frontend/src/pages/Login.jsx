
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FaLock,
  FaShieldAlt,
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaArrowRight,
  FaCheckCircle,
} from "react-icons/fa";

import api from "../services/api";
import { saveToken, saveUser } from "../utils/auth";
import "../styles/login.css";

export default function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [focused, setFocused] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    // Correct email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      // Password-only authentication
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      const data = response.data || {};

      const token =
        data.access_token ||
        data.token ||
        data.jwt_token;

      if (!token) {
        throw new Error(
          "The server did not return an authentication token."
        );
      }

      saveToken(token);

      if (data.user) {
        saveUser(data.user);
      }

      setSuccess("Login successful. Redirecting...");

      navigate("/dashboard");

    } catch (err) {
      console.error("LOGIN ERROR:", err);

      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Unable to sign in. Please try again.";

      setError(message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-grid" />
      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />

      <nav className="login-navbar">
        <div
          className="login-logo"
          onClick={() => navigate("/")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigate("/");
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Go to CipherCore home"
        >
          <span>🔐</span>
          CipherCore
        </div>

        <div className="login-nav-right">
          <span>Don't have an account?</span>
          <Link to="/register">Create account</Link>
        </div>
      </nav>

      <main className="login-container">

        <section className="login-intro">

          <div className="login-badge">
            <span />
            SECURE ACCESS
          </div>

          <h1>
            Welcome
            <br />
            <span>back.</span>
          </h1>

          <p>
            Sign in to access your protected files,
            secure vault, encryption tools and
            account security controls.
          </p>

          <div className="login-security-visual">

            <div className="login-orbit orbit-a" />
            <div className="login-orbit orbit-b" />

            <div className="login-shield">
              <div className="shield-ring" />
              <FaShieldAlt />
              <span>PROTECTED</span>
            </div>

            <div className="login-floating login-float-one">
              <FaLock />
              <span>ENCRYPTED ACCESS</span>
            </div>

            <div className="login-floating login-float-two">
              <FaCheckCircle />
              <span>SECURITY VERIFIED</span>
            </div>

          </div>

        </section>

        <section className="login-card">

          <div className="login-card-header">

            <div className="login-card-icon">
              <FaLock />
            </div>

            <div>
              <h2>Sign in</h2>
              <p>Access your CipherCore account</p>
            </div>

          </div>


          {error && (
            <div className="login-alert login-error" role="alert">
              <span>!</span>
              {error}
            </div>
          )}

          {success && (
            <div
              className="login-alert login-success"
              role="status"
            >
              <FaCheckCircle />
              {success}
            </div>
          )}


          <form onSubmit={handleSubmit}>

            <div className="login-form-group">

              <label htmlFor="login-email">
                Email address
              </label>

              <div
                className={`login-input ${
                  focused === "email" ? "focused" : ""
                }`}
              >

                <FaEnvelope className="login-input-icon" />

                <input
                  id="login-email"
                  type="email"
                  name="email"
                  value={form.email}
                  placeholder="Enter your email"
                  autoComplete="username"
                  required
                  disabled={loading}
                  onFocus={() => setFocused("email")}
                  onBlur={() => setFocused("")}
                  onChange={handleChange}
                />

              </div>

            </div>


            <div className="login-form-group">

              <label htmlFor="login-password">
                Password
              </label>

              <div
                className={`login-input ${
                  focused === "password" ? "focused" : ""
                }`}
              >

                <FaLock className="login-input-icon" />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={loading}
                  onFocus={() => setFocused("password")}
                  onBlur={() => setFocused("")}
                  onChange={handleChange}
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  disabled={loading}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>

              </div>

            </div>


            <div className="login-options">

              <label className="remember-me">
                <input
                  type="checkbox"
                  name="remember_me"
                />
                Remember me
              </label>

              <Link
                to="/forgot-password"
                className="forgot-link"
              >
                Forgot password?
              </Link>

            </div>


            <button
              className="login-submit"
              type="submit"
              disabled={loading}
            >

              {loading ? (
                <>
                  <span className="login-spinner" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <FaArrowRight />
                </>
              )}

            </button>

          </form>


          <div className="login-divider">
            <span />
            <p>SECURE AUTHENTICATION</p>
            <span />
          </div>


          <div className="login-security-note">
            <FaShieldAlt />

            <span>
              Your account is protected by password authentication.
            </span>
          </div>


          <div className="login-register">
            New to CipherCore?
            <Link to="/register">
              Create an account
            </Link>
          </div>

        </section>

      </main>


      <footer className="login-footer">
        <span>🔐 CipherCore</span>
        <span>Secure. Private. Protected.</span>
        <span>© 2026 CipherCore</span>
      </footer>

    </div>
  );
}
