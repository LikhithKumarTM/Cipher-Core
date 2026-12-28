
import { useState, useRef } from "react";
import {
  FaUpload,
  FaLock,
  FaBolt,
  FaFile,
  FaShieldAlt,
  FaKey,
  FaCheckCircle,
  FaTimes,
  FaFingerprint,
  FaEye,
  FaEyeSlash,
} from "react-icons/fa";

import api from "../services/api";
import "../styles/decrypt.css";

export default function Encrypt() {
  const [file, setFile] = useState(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [encrypting, setEncrypting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const otpRefs = useRef([]);

  const passwordChecks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  const getToken = () =>
    localStorage.getItem("token") ||
    localStorage.getItem("access_token");

  const getUserEmail = () => {
    const savedEmail = localStorage.getItem("user_email");

    if (savedEmail) {
      return savedEmail.trim().toLowerCase();
    }

    try {
      const savedUser = localStorage.getItem("user");
      const user = savedUser ? JSON.parse(savedUser) : null;

      if (user?.email) {
        return user.email.trim().toLowerCase();
      }
    } catch (err) {
      console.error("USER DATA ERROR:", err);
    }

    return "";
  };

  const resetOtp = () => {
    setOtp("");
    setOtpSent(false);
    setOtpVerified(false);
    setVerifyingOtp(false);
    otpRefs.current = [];
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];

    setError("");
    setMessage("");
    setProgress(0);
    resetOtp();
    setFile(selectedFile || null);
  };

  const removeFile = () => {
    if (encrypting) return;

    setFile(null);
    setPassword("");
    resetOtp();
    setProgress(0);
    setMessage("");
    setError("");

    const input = document.getElementById("encrypt-file");
    if (input) input.value = "";
  };

  // Send OTP to the registered email.
  const sendOTP = async () => {
    setError("");
    setMessage("");

    if (!file) {
      setError("Please select a file before requesting an OTP.");
      return;
    }

    if (!isPasswordValid) {
      setError("Please satisfy all five password requirements first.");
      return;
    }

    const token = getToken();

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    const email = getUserEmail();

    if (!email) {
      setError("Registered email not found. Please log in again.");
      return;
    }

    try {
      const response = await api.post(
        "/otp/send",
        { email },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setOtp("");
      setOtpSent(true);
      setOtpVerified(false);

      setMessage(
        response.data?.message ||
          "OTP sent to your registered email."
      );

      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err) {
      console.error("SEND OTP ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Failed to send OTP. Please try again."
      );
    }
  };

  // Handle typing and moving between the six boxes.
  const handleOtpChange = (index, rawValue) => {
    const digits = rawValue.replace(/\D/g, "");

    setOtpVerified(false);
    setError("");
    setMessage("");

    if (digits.length > 1) {
      const pastedOtp = digits.slice(0, 6);
      setOtp(pastedOtp);

      otpRefs.current[Math.min(pastedOtp.length, 5)]?.focus();
      return;
    }

    const currentOtp = otp.split("");
    currentOtp[index] = digits;

    const nextOtp = currentOtp.join("").slice(0, 6);
    setOtp(nextOtp);

    if (digits && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      if (otp[index]) {
        const digits = otp.split("");
        digits[index] = "";

        setOtp(digits.join(""));
        setOtpVerified(false);
        setError("");
      } else if (index > 0) {
        otpRefs.current[index - 1]?.focus();
      }
    }

    if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowRight" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();

    const pastedOtp = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    setOtp(pastedOtp);
    setOtpVerified(false);
    setError("");
    setMessage("");

    otpRefs.current[Math.min(pastedOtp.length, 5)]?.focus();
  };

  // Verify the OTP with the Flask backend.
  const verifyOTP = async () => {
    setError("");
    setMessage("");

    if (!otpSent) {
      setError("Please request an OTP first.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter all six OTP digits.");
      return;
    }

    const token = getToken();

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    const email = getUserEmail();

    if (!email) {
      setError("Registered email not found. Please log in again.");
      return;
    }

    setVerifyingOtp(true);

    try {
      const response = await api.post(
        "/otp/check",
        { email, otp },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data?.verified === true) {
        setOtpVerified(true);
        setMessage("OTP verified successfully. You can encrypt your file.");
      } else {
        setOtpVerified(false);
        setError(response.data?.message || "OTP verification failed.");
      }
    } catch (err) {
      console.error("OTP VERIFY ERROR:", err);

      setOtpVerified(false);
      setError(
        err.response?.data?.message ||
          "Invalid or expired OTP. Please try again."
      );
    } finally {
      setVerifyingOtp(false);
    }
  };

  // Encrypt the selected file.
  const handleEncrypt = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const token = getToken();

    if (!token) {
      setError("Please log in again.");
      return;
    }

    if (!file) {
      setError("Please select a file to encrypt.");
      return;
    }

    if (!isPasswordValid) {
      setError("Password must satisfy all five requirements.");
      return;
    }

    if (!otpSent || !/^\d{6}$/.test(otp)) {
      setError("Please request and enter your six-digit OTP.");
      return;
    }

    if (!otpVerified) {
      setError("Please verify your OTP before encrypting.");
      return;
    }

    setEncrypting(true);
    setProgress(10);

    let timer;

    try {
      timer = setInterval(() => {
        setProgress((previous) =>
          previous >= 90 ? previous : previous + 5
        );
      }, 150);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("password", password);
      formData.append("otp", otp);

      const response = await api.post(
        "/encrypt/encrypt",
        formData,
        {
          timeout: 120000,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      clearInterval(timer);
      timer = null;

      setProgress(100);
      setMessage(
        response.data?.message || "File encrypted successfully."
      );

      setFile(null);
      setPassword("");
      resetOtp();

      const fileInput = document.getElementById("encrypt-file");
      if (fileInput) fileInput.value = "";
    } catch (err) {
      console.error("ENCRYPT ERROR:", err);

      setProgress(0);

      setError(
        err.response?.data?.message ||
          "Encryption failed. Check the backend terminal."
      );
    } finally {
      if (timer) clearInterval(timer);
      setEncrypting(false);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return "0 KB";

    const mb = bytes / (1024 * 1024);

    return mb >= 1
      ? `${mb.toFixed(2)} MB`
      : `${(bytes / 1024).toFixed(2)} KB`;
  };

  return (
    <div className="decrypt-page">
      <div className="decrypt-grid" />
      <div className="decrypt-glow decrypt-glow-left" />
      <div className="decrypt-glow decrypt-glow-right" />

      <div className="decrypt-particles">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} />
        ))}
      </div>

      <header className="decrypt-header">
        <div>
          <div className="decrypt-badge">
            <span />
            SECURE ENCRYPTION
          </div>

          <h1>
            Encrypt your <span>files.</span>
          </h1>

          <p>
            Protect sensitive files with CipherCore's secure
            encryption system.
          </p>
        </div>

        <div className="decrypt-status">
          <FaShieldAlt />
          <div>
            <strong>Protected</strong>
            <small>Encryption Engine</small>
          </div>
        </div>
      </header>

      <main className="decrypt-content">
        <section className="decrypt-main-card">
          <div className="decrypt-title">
            <div className="decrypt-title-icon">
              <FaLock />
            </div>
            <div>
              <h2>File Encryption</h2>
              <p>Secure your file with encryption.</p>
            </div>
          </div>

          {/* FILE UPLOAD */}
          {!file ? (
            <label className="decrypt-drop" htmlFor="encrypt-file">
              <input
                id="encrypt-file"
                type="file"
                onChange={handleFileChange}
                disabled={encrypting}
              />

              <div className="decrypt-upload-icon">
                <FaUpload />
              </div>

              <h3>Select file to encrypt</h3>
              <p>Click here to browse your file</p>
              <span>Files are securely processed</span>
            </label>
          ) : (
            <div className="decrypt-selected-file">
              <div className="decrypt-file-icon">
                <FaFile />
              </div>

              <div className="decrypt-file-info">
                <strong>{file.name}</strong>
                <span>{formatSize(file.size)}</span>
              </div>

              <button
                type="button"
                onClick={removeFile}
                disabled={encrypting}
                aria-label="Remove file"
              >
                <FaTimes />
              </button>
            </div>
          )}

          <div className="decrypt-form">
            <div className="decrypt-form-heading">
              <FaShieldAlt />
              <span>Encryption Security</span>
            </div>

            {/* PASSWORD */}
            <div className="decrypt-field">
              <label htmlFor="encrypt-password">
                Encryption Password
              </label>

              <div
                className="decrypt-input"
                style={{ position: "relative" }}
              >
                <FaKey />

                <input
                  id="encrypt-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your encryption password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                    setMessage("");
                    resetOtp();
                  }}
                  disabled={encrypting}
                  autoComplete="new-password"
                  style={{ paddingRight: "50px" }}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  disabled={encrypting}
                  title={showPassword ? "Hide password" : "Show password"}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: "#9aa9bd",
                    cursor: "pointer",
                    padding: "6px",
                    fontSize: "17px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 10,
                  }}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            {/* PASSWORD REQUIREMENTS */}
            <div className="password-requirements" aria-live="polite">
              <h4>Password must contain:</h4>

              {[
                ["length", "At least 8 characters"],
                ["uppercase", "One uppercase letter (A-Z)"],
                ["lowercase", "One lowercase letter (a-z)"],
                ["number", "One number (0-9)"],
                ["special", "One special character (@, #, $, !, etc.)"],
              ].map(([key, label]) => (
                <p
                  key={key}
                  className={passwordChecks[key] ? "valid" : "invalid"}
                >
                  <span aria-hidden="true">
                    {passwordChecks[key] ? "✓" : "○"}
                  </span>{" "}
                  {label}
                </p>
              ))}
            </div>

            {/* SIX-BOX OTP */}
            <div className="decrypt-field otp-verification">
              <label>Email Verification OTP</label>

              <div
                className="otp-boxes"
                role="group"
                aria-label="Enter six-digit OTP"
              >
                {Array.from({ length: 6 }, (_, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpRefs.current[index] = el;
                    }}
                    className={`otp-box ${
                      otp[index] ? "otp-filled" : ""
                    }`}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={1}
                    aria-label={`OTP digit ${index + 1}`}
                    value={otp[index] || ""}
                    disabled={!otpSent || encrypting || otpVerified}
                    onChange={(e) =>
                      handleOtpChange(index, e.target.value)
                    }
                    onKeyDown={(e) => handleOtpKeyDown(e, index)}
                    onPaste={handleOtpPaste}
                  />
                ))}
              </div>

              <p className="otp-hint">
                <span className="otp-pulse-dot" />
                Enter the six-digit code sent to your registered email
              </p>

              <div className="otp-button-row">
                <button
                  type="button"
                  className="decrypt-send-otp"
                  onClick={sendOTP}
                  disabled={
                    otpSent ||
                    encrypting ||
                    verifyingOtp ||
                    !file ||
                    !isPasswordValid
                  }
                >
                  {otpSent ? "✓ OTP Sent" : "✉ Send OTP"}
                </button>

                <button
                  type="button"
                  className="otp-verify-button"
                  onClick={verifyOTP}
                  disabled={
                    !otpSent ||
                    otp.length !== 6 ||
                    otpVerified ||
                    verifyingOtp ||
                    encrypting
                  }
                >
                  {verifyingOtp
                    ? "Verifying..."
                    : otpVerified
                    ? "✓ Verified"
                    : "Verify OTP"}
                </button>
              </div>

              {otpVerified && (
                <p className="otp-verified-note">
                  <FaCheckCircle /> Email OTP verified successfully
                </p>
              )}
            </div>

            {/* ERROR */}
            {error && (
              <div className="decrypt-alert decrypt-error" role="alert">
                <FaTimes />
                <span>{error}</span>
              </div>
            )}

            {/* SUCCESS */}
            {message && (
              <div
                className="decrypt-alert decrypt-success"
                role="status"
              >
                <FaCheckCircle />
                <span>{message}</span>
              </div>
            )}

            {/* PROGRESS */}
            {encrypting && (
              <div className="decrypt-progress">
                <div className="decrypt-progress-header">
                  <span>Encrypting file...</span>
                  <strong>{progress}%</strong>
                </div>

                <div className="decrypt-progress-track">
                  <div
                    className="decrypt-progress-bar"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <small>Encryption request in progress</small>
              </div>
            )}

            {/* ENCRYPT BUTTON */}
            <button
              type="button"
              className="decrypt-button"
              onClick={handleEncrypt}
              disabled={
                encrypting ||
                !file ||
                !isPasswordValid ||
                !otpSent ||
                !otpVerified ||
                otp.length !== 6
              }
            >
              {encrypting ? (
                <>
                  <span className="decrypt-spinner" />
                  Encrypting...
                </>
              ) : (
                <>
                  <FaLock />
                  Encrypt File
                  <FaBolt />
                </>
              )}
            </button>
          </div>
        </section>

        {/* SIDE PANEL */}
        <aside className="decrypt-side">
          <div className="decrypt-visual">
            <div className="decrypt-orbit decrypt-orbit-one" />
            <div className="decrypt-orbit decrypt-orbit-two" />

            <div className="decrypt-core">
              <FaLock />
              <span>AES</span>
              <small>SECURE</small>
            </div>
          </div>

          <h2>
            Protect securely.
            <br />
            <span>Keep control.</span>
          </h2>

          <p>
            Protect your files using your encryption password and
            registered-email verification.
          </p>

          <div className="decrypt-features">
            <EncryptFeature
              icon={<FaShieldAlt />}
              title="Secure Encryption"
              text="Protect files through your encryption service."
            />

            <EncryptFeature
              icon={<FaKey />}
              title="Password Protected"
              text="Require a password that meets all five conditions."
            />

            <EncryptFeature
              icon={<FaFingerprint />}
              title="OTP Verification"
              text="Verify your email OTP before encryption."
            />
          </div>
        </aside>
      </main>

      <footer className="decrypt-footer">
        <span>🔐 CipherCore Security Suite</span>
        <span>Secure • Private • Protected</span>
        <span>© 2026</span>
      </footer>
    </div>
  );
}

function EncryptFeature({ icon, title, text }) {
  return (
    <div className="decrypt-feature">
      <div className="decrypt-feature-icon">{icon}</div>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
    </div>
  );
}
