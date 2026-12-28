import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/verify-otp.css";

export default function VerifyOTP() {
  const navigate = useNavigate();

  const email = localStorage.getItem("verify_email");

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleVerify = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!email) {
      setError("Email not found. Please register again.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/otp/verify", {
        email,
        otp,
      });

      if (response.status === 200) {
        setMessage(
          response.data?.message || "Account verified successfully."
        );

        localStorage.removeItem("verify_email");

        setTimeout(() => {
          navigate("/login");
        }, 1500);
      }
    } catch (err) {
      console.error("OTP VERIFY ERROR:", err);

      if (err.response) {
        setError(
          err.response.data?.message || "OTP verification failed."
        );
      } else {
        setError("Unable to connect to the server.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setMessage("");
    setError("");

    if (!email) {
      setError("Email not found. Please register again.");
      return;
    }

    setResending(true);

    try {
      const response = await api.post("/otp/send", { email });

      if (response.status === 200) {
        setMessage(
          response.data?.message ||
            "A new OTP has been sent to your email."
        );
      }
    } catch (err) {
      console.error("RESEND OTP ERROR:", err);

      if (err.response) {
        setError(
          err.response.data?.message || "Unable to resend OTP."
        );
      } else {
        setError("Unable to connect to the server.");
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="verify-page">
      <div className="verify-bg-grid" />
      <div className="verify-glow verify-glow-one" />
      <div className="verify-glow verify-glow-two" />

      <nav className="verify-navbar">
        <button
          type="button"
          className="verify-brand"
          onClick={() => navigate("/")}
        >
          <span className="brand-icon">C</span>
          <span>Cipher<span>Core</span></span>
        </button>

        <div className="verify-nav-text">
          Account Verification
          <span className="nav-status">
            <i /> Secure
          </span>
        </div>
      </nav>

      <main className="verify-main">
        <section className="verify-visual">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="visual-orbit orbit-three" />

          <div className="shield-wrap">
            <div className="shield-ring" />
            <div className="shield-icon">✓</div>
          </div>

          <div className="floating-security-card card-top">
            <span>✉</span>
            <div>
              <strong>Email OTP</strong>
              <small>Verification code</small>
            </div>
          </div>

          <div className="floating-security-card card-bottom">
            <span>🛡</span>
            <div>
              <strong>Secure Access</strong>
              <small>Identity protected</small>
            </div>
          </div>

          <div className="visual-copy">
            <span>IDENTITY PROTECTION</span>
            <h2>One more step to<br /><strong>secure your account.</strong></h2>
            <p>
              Verify your email address to activate your CipherCore account
              and continue securely.
            </p>
          </div>
        </section>

        <section className="verify-card">
          <div className="verify-card-shine" />

          <div className="verify-icon">
            <span>✉</span>
          </div>

          <div className="verify-heading">
            <span className="verify-badge">EMAIL VERIFICATION</span>
            <h1>Verify Your Email</h1>
            <p>
              Enter the 6-digit verification code we sent to your email
              address.
            </p>
          </div>

          <div className="verify-email-box">
            <span className="email-mini-icon">✉</span>
            <div>
              <small>Code sent to</small>
              <strong>{email || "your email"}</strong>
            </div>
            <span className="email-check">✓</span>
          </div>

          <form onSubmit={handleVerify}>
            <label htmlFor="otp">Enter verification code</label>

            <div className="otp-input-wrap">
              <span className="otp-lock">⌁</span>
              <input
                id="otp"
                type="text"
                value={otp}
                onChange={(e) => {
                  const value = e.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6);

                  setOtp(value);
                  setError("");
                  setMessage("");
                }}
                placeholder="000000"
                maxLength={6}
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                disabled={loading}
                aria-label="6 digit OTP"
              />
              <span className="otp-count">{otp.length}/6</span>
            </div>

            <div className="otp-dots" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <span
                  key={index}
                  className={index < otp.length ? "filled" : ""}
                />
              ))}
            </div>

            {error && (
              <div className="otp-message otp-error">
                <span>!</span>
                {error}
              </div>
            )}

            {message && (
              <div className="otp-message otp-success">
                <span>✓</span>
                {message}
              </div>
            )}

            <button
              className="verify-submit"
              type="submit"
              disabled={loading || otp.length !== 6}
            >
              <span>
                {loading ? "Verifying..." : "Verify & Continue"}
              </span>
              {!loading && <b>→</b>}
              {loading && <i className="button-spinner" />}
            </button>
          </form>

          <div className="otp-footer">
            <span>Didn't receive the OTP?</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? "Sending..." : "Resend OTP"}
            </button>
          </div>

          <div className="register-again">
            <span>Wrong email?</span>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem("verify_email");
                navigate("/register");
              }}
            >
              Register Again
            </button>
          </div>

          <div className="verification-note">
            <span>🔒</span>
            <p>
              Your verification code is used only to confirm ownership of
              this email address.
            </p>
          </div>
        </section>
      </main>

      <footer className="verify-footer">
        <span>© CipherCore Security Suite</span>
        <span><i /> Protected verification environment</span>
      </footer>
    </div>
  );
}
