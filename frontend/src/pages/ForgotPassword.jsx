
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaLock,
  FaEnvelope,
  FaShieldAlt,
  FaArrowRight,
  FaCheckCircle,
  FaKey,
  FaEye,
  FaEyeSlash,
  FaUserPlus,
} from "react-icons/fa";

import api from "../services/api";
import "../styles/forgot-password.css";

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

  const sendOtp = async (e) => {
    e.preventDefault();
    clearMessages();

    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a valid registered email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/forgot-password", {
        email: cleanEmail,
      });

      setEmail(cleanEmail);
      setSuccess(
        response.data?.message || "Please check your email for the OTP."
      );
      setStep(2);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to send OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    clearMessages();

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Enter the 6-digit OTP sent to your email.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/verify-reset-otp", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });

      setSuccess(response.data?.message || "OTP verified successfully.");
      setStep(3);
    } catch (err) {
      setError(
        err.response?.data?.message || "Invalid or expired OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    clearMessages();

    if (!password || !confirmPassword) {
      setError("Enter and confirm your new password.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError(
        "Use at least 8 characters, including one letter and one number."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/reset-password", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        new_password: password,
        confirm_password: confirmPassword,
      });

      setSuccess(
        response.data?.message || "Password reset successfully."
      );

      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="recovery-page">
      {/* Top navigation */}
      <header className="recovery-navbar">
        <Link to="/login" className="recovery-brand">
          <span className="brand-lock">
            <FaLock />
          </span>
          <span>CipherCore</span>
        </Link>

        <div className="recovery-nav-right">
          <span>Remember your password?</span>
          <Link to="/login">Sign in</Link>
          <Link to="/register" className="recovery-create-link">
            Create account
          </Link>
        </div>
      </header>

      {/* Main two-column layout */}
      <section className="recovery-layout">
        {/* Left welcome section */}
        <div className="recovery-hero">
          <div className="recovery-badge">
            <span className="recovery-status-dot" />
            SECURE ACCOUNT RECOVERY
          </div>

          <h1>
            Recover your
            <br />
            <span>account.</span>
          </h1>

          <p className="recovery-hero-description">
            Regain access to your protected files, secure vault,
            encryption tools and CipherCore security controls.
          </p>

          <div className="recovery-visual">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="orbit orbit-three" />

            <div className="recovery-floating-label">
              <FaLock />
              <span>SECURE RECOVERY</span>
            </div>

            <div className="recovery-shield">
              <div className="recovery-shield-inner">
                <FaShieldAlt />
                <span>PROTECTED</span>
              </div>
            </div>

            <div className="recovery-verified-label">
              <FaCheckCircle />
              <span>ACCOUNT SECURITY</span>
            </div>
          </div>

          <div className="recovery-benefits">
            <div className="recovery-benefit">
              <span className="benefit-icon">
                <FaKey />
              </span>
              <div>
                <strong>Email OTP verification</strong>
                <p>Verify your registered email address.</p>
              </div>
            </div>

            <div className="recovery-benefit">
              <span className="benefit-icon">
                <FaShieldAlt />
              </span>
              <div>
                <strong>Protected password reset</strong>
                <p>Create a new password for your account.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right recovery form */}
        <div className="recovery-form-column">
          <div className="recovery-form-card">
            <div className="recovery-form-heading">
              <div className="recovery-form-icon">
                {step === 1 && <FaEnvelope />}
                {step === 2 && <FaKey />}
                {step === 3 && <FaLock />}
              </div>

              <div>
                <h2>
                  {step === 1 && "Forgot password?"}
                  {step === 2 && "Verify OTP"}
                  {step === 3 && "Create new password"}
                </h2>

                <p>
                  {step === 1 && "Recover your CipherCore account"}
                  {step === 2 && "Verify your email to continue"}
                  {step === 3 && "Choose a strong new password"}
                </p>
              </div>
            </div>

            {/* Progress indicator */}
            <div className="recovery-steps">
              {["Email", "Verify OTP", "New password"].map(
                (label, index) => {
                  const number = index + 1;

                  return (
                    <div
                      key={label}
                      className={`recovery-step ${
                        step === number ? "active" : ""
                      } ${step > number ? "completed" : ""}`}
                    >
                      <span className="recovery-step-circle">
                        {step > number ? <FaCheckCircle /> : number}
                      </span>
                      <span className="recovery-step-label">{label}</span>
                    </div>
                  );
                }
              )}
            </div>

            {step === 1 && (
              <form onSubmit={sendOtp} noValidate>
                <div className="recovery-field">
                  <label htmlFor="recovery-email">Email address</label>

                  <div className="recovery-input">
                    <FaEnvelope className="recovery-input-icon" />
                    <input
                      id="recovery-email"
                      type="email"
                      name="email"
                      placeholder="Enter your registered email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <button
                  className="recovery-submit"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Sending OTP..." : "Send Recovery OTP"}
                  {!loading && <FaArrowRight />}
                </button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={verifyOtp} noValidate>
                <div className="recovery-email-notice">
                  OTP sent to <strong>{email}</strong>
                </div>

                <div className="recovery-field">
                  <label htmlFor="recovery-otp">6-digit verification code</label>

                  <div className="recovery-input">
                    <FaKey className="recovery-input-icon" />
                    <input
                      id="recovery-otp"
                      type="text"
                      name="otp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="Enter your OTP"
                      value={otp}
                      onChange={(e) =>
                        setOtp(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                      maxLength={6}
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <button
                  className="recovery-submit"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                  {!loading && <FaArrowRight />}
                </button>

                <button
                  className="recovery-back-button"
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    clearMessages();
                    setStep(1);
                  }}
                >
                  Change email address
                </button>
              </form>
            )}

            {step === 3 && (
              <form onSubmit={resetPassword} noValidate>
                <div className="recovery-field">
                  <label htmlFor="recovery-password">New password</label>

                  <div className="recovery-input">
                    <FaLock className="recovery-input-icon" />
                    <input
                      id="recovery-password"
                      type={showPassword ? "text" : "password"}
                      name="new_password"
                      placeholder="Create a new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="recovery-eye"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((value) => !value)}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                <div className="recovery-field">
                  <label htmlFor="recovery-confirm-password">
                    Confirm password
                  </label>

                  <div className="recovery-input">
                    <FaLock className="recovery-input-icon" />
                    <input
                      id="recovery-confirm-password"
                      type={showConfirm ? "text" : "password"}
                      name="confirm_password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="recovery-eye"
                      aria-label={showConfirm ? "Hide password" : "Show password"}
                      onClick={() => setShowConfirm((value) => !value)}
                    >
                      {showConfirm ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                <p className="recovery-password-hint">
                  Minimum 8 characters, with at least one letter and one number.
                </p>

                <button
                  className="recovery-submit"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Updating password..." : "Reset Password"}
                  {!loading && <FaArrowRight />}
                </button>
              </form>
            )}

            {error && (
              <div className="recovery-message recovery-error" role="alert">
                <span className="message-symbol">!</span>
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="recovery-message recovery-success" role="status">
                <FaCheckCircle />
                <span>{success}</span>
              </div>
            )}

            <div className="recovery-secure-divider">
              <span />
              <small>SECURE AUTHENTICATION</small>
              <span />
            </div>

            <div className="recovery-security-note">
              <FaShieldAlt />
              <p>
                Your account recovery is protected. Never share your OTP
                or password with anyone.
              </p>
            </div>

            <div className="recovery-form-footer">
              <FaLock />
              <Link to="/login">Back to Sign in</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
