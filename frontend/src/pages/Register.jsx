import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FaUser,
  FaEnvelope,
  FaPhone,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaShieldAlt,
  FaCheckCircle,
  FaArrowRight,
} from "react-icons/fa";

import api from "../services/api";
import "../styles/register.css";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    confirm_password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [focused, setFocused] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setError("");
    setSuccess("");

    if (name === "phone") {
      setForm((prev) => ({
        ...prev,
        phone: value.replace(/\D/g, "").slice(0, 10),
      }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateField = (name, value) => {
    switch (name) {
      case "full_name":
        if (value.trim().length < 2) {
          return "Please enter your full name.";
        }
        break;

      case "email": {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(value.trim())) {
          return "Please enter a complete, valid email address.";
        }
        break;
      }

      case "phone":
        if (!/^[6-9]\d{9}$/.test(value)) {
          return "Enter a valid 10-digit Indian mobile number.";
        }
        break;

      case "password":
        if (value.length < 8) {
          return "Password must contain at least 8 characters.";
        }

        if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
          return "Password must contain at least one letter and one number.";
        }
        break;

      case "confirm_password":
        if (value !== form.password) {
          return "Passwords do not match.";
        }
        break;

      default:
        break;
    }

    return "";
  };

  // Enter moves to the next input only after validating the current field.
  const handleFormKeyDown = (e) => {
    if (
      e.key !== "Enter" ||
      e.shiftKey ||
      e.isComposing ||
      e.defaultPrevented
    ) {
      return;
    }

    const target = e.target;

    if (!(target instanceof HTMLInputElement)) return;
    if (target.type === "checkbox" || target.type === "button") return;

    e.preventDefault();

    const fieldError = validateField(target.name, target.value);

    if (fieldError) {
      setError(fieldError);
      target.focus();
      return;
    }

    setError("");

    const fields = Array.from(
      e.currentTarget.querySelectorAll(
        'input:not([type="hidden"]):not([type="checkbox"]):not([type="submit"]):not([type="button"]):not([disabled])'
      )
    );

    const currentIndex = fields.indexOf(target);
    const nextField = fields[currentIndex + 1];

    if (nextField) {
      nextField.focus();
    } else {
      e.currentTarget.requestSubmit();
    }
  };

  const getPasswordStrength = () => {
    const password = form.password;

    if (!password) {
      return {
        label: "",
        width: "0%",
        className: "",
      };
    }

    let score = 0;

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 2) {
      return {
        label: "Weak password",
        width: "35%",
        className: "weak",
      };
    }

    if (score <= 4) {
      return {
        label: "Medium password",
        width: "65%",
        className: "medium",
      };
    }

    return {
      label: "Strong password",
      width: "100%",
      className: "strong",
    };
  };

  const passwordStrength = getPasswordStrength();

  const validateForm = () => {
    for (const name of [
      "full_name",
      "email",
      "phone",
      "password",
      "confirm_password",
    ]) {
      if (!String(form[name] ?? "").trim()) {
        return "Please fill in all fields.";
      }

      const fieldError = validateField(name, form[name]);

      if (fieldError) return fieldError;
    }

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    const termsCheckbox = document.getElementById("register-terms");

    if (!termsCheckbox?.checked) {
      setError("Please accept the Terms & Conditions to continue.");
      return;
    }

    setLoading(true);

    try {
      const email = form.email.trim().toLowerCase();

      const response = await api.post("/auth/register", {
        full_name: form.full_name.trim(),
        email,
        phone: form.phone,
        password: form.password,
      });

      if (response.status === 201) {
        setSuccess(
          response.data?.message ||
            "Registration successful. OTP sent to your email."
        );

        const registeredEmail = response.data?.email || email;

        localStorage.setItem("verify_email", registeredEmail);
        localStorage.setItem("registration_email", registeredEmail);

        window.setTimeout(() => {
          navigate("/verify-otp");
        }, 1000);
      } else {
        setError("Registration could not be completed. Please try again.");
      }
    } catch (err) {
      console.error("REGISTRATION ERROR:", err);

      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-grid"></div>
      <div className="register-glow glow-left"></div>
      <div className="register-glow glow-right"></div>

      <nav className="register-navbar">
        <Link to="/" className="register-logo">
          🔐 CipherCore
        </Link>

        <div className="register-nav-right">
          <span>Already have an account?</span>
          <Link to="/login">Login</Link>
        </div>
      </nav>

      <main className="register-container">
        <section className="register-intro">
          <div className="intro-badge">
            <span></span>
            SECURE REGISTRATION
          </div>

          <h1>
            Create your
            <br />
            <span>secure account.</span>
          </h1>

          <p>
            Join CipherCore and protect your sensitive files with modern
            encryption and security controls.
          </p>

          <div className="security-points">
            <SecurityPoint
              icon={<FaShieldAlt />}
              title="Advanced Protection"
              text="Built around secure file protection."
            />

            <SecurityPoint
              icon={<FaCheckCircle />}
              title="Email Verification"
              text="Verify your account using OTP."
            />

            <SecurityPoint
              icon={<FaLock />}
              title="Secure Storage"
              text="Keep your protected files organized."
            />
          </div>
        </section>

        <section className="register-card">
          <div className="register-card-header">
            <div className="register-icon">
              <FaShieldAlt />
            </div>

            <div>
              <h2>Create Account</h2>
              <p>Enter your details to get started.</p>
            </div>
          </div>

          {error && (
            <div className="register-alert error" role="alert">
              <span>!</span>
              {error}
            </div>
          )}

          {success && (
            <div className="register-alert success" role="status">
              <FaCheckCircle />
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown}>
            <InputField
              label="Full Name"
              name="full_name"
              type="text"
              placeholder="Enter your full name"
              icon={<FaUser />}
              value={form.full_name}
              onChange={handleChange}
              focused={focused}
              setFocused={setFocused}
            />

            <InputField
              label="Email Address"
              name="email"
              type="email"
              placeholder="Enter your email address"
              icon={<FaEnvelope />}
              value={form.email}
              onChange={handleChange}
              focused={focused}
              setFocused={setFocused}
            />

            <InputField
              label="Phone Number"
              name="phone"
              type="tel"
              placeholder="10-digit mobile number"
              icon={<FaPhone />}
              value={form.phone}
              onChange={handleChange}
              focused={focused}
              setFocused={setFocused}
            />

            <div className="form-group">
              <label htmlFor="register-password">Password</label>

              <div
                className={
                  focused === "password"
                    ? "input-wrapper focused"
                    : "input-wrapper"
                }
              >
                <FaLock className="input-icon" />

                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  placeholder="Create a strong password"
                  onChange={handleChange}
                  onFocus={() => setFocused("password")}
                  onBlur={() => setFocused("")}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              {form.password && (
                <div className="password-strength">
                  <div className="strength-track">
                    <div
                      className={`strength-bar ${passwordStrength.className}`}
                      style={{ width: passwordStrength.width }}
                    ></div>
                  </div>

                  <span className={passwordStrength.className}>
                    {passwordStrength.label}
                  </span>
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="register-confirm-password">
                Confirm Password
              </label>

              <div
                className={
                  focused === "confirm_password"
                    ? "input-wrapper focused"
                    : "input-wrapper"
                }
              >
                <FaLock className="input-icon" />

                <input
                  id="register-confirm-password"
                  type={showConfirm ? "text" : "password"}
                  name="confirm_password"
                  value={form.confirm_password}
                  placeholder="Confirm your password"
                  onChange={handleChange}
                  onFocus={() => setFocused("confirm_password")}
                  onBlur={() => setFocused("")}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  aria-label={
                    showConfirm
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  onClick={() => setShowConfirm((prev) => !prev)}
                >
                  {showConfirm ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              {form.confirm_password && (
                <div
                  className={
                    form.password === form.confirm_password
                      ? "match-message correct"
                      : "match-message"
                  }
                >
                  {form.password === form.confirm_password
                    ? "✓ Passwords match"
                    : "Passwords do not match"}
                </div>
              )}
            </div>

            <div className="terms-section">
              <h3>Terms &amp; Conditions</h3>

              <ul className="terms-list">
                <li>
                  <FaCheckCircle />
                  <span>
                    Only one account is permitted per email address and phone
                    number.
                  </span>
                </li>

                <li>
                  <FaCheckCircle />
                  <span>
                    Keep your secret key safe. If it is lost or forgotten, it
                    cannot be recovered. Encrypted files that depend on that
                    key may become permanently inaccessible.
                  </span>
                </li>

                <li>
                  <FaCheckCircle />
                  <span>
                    You are responsible for keeping your account credentials
                    and secret key secure.
                  </span>
                </li>
              </ul>

              <div className="terms">
                <input
                  id="register-terms"
                  type="checkbox"
                  required
                />

                <label htmlFor="register-terms">
                  I have read and agree to the Terms &amp; Conditions and
                  understand that my secret key cannot be recovered if lost.
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="register-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Creating Account...
                </>
              ) : (
                <>
                  Create Secure Account
                  <FaArrowRight />
                </>
              )}
            </button>
          </form>

          <div className="register-footer">
            Already have an account? <Link to="/login">Login here</Link>
          </div>
        </section>
      </main>
    </div>
  );
}

function InputField({
  label,
  name,
  type,
  placeholder,
  icon,
  value,
  onChange,
  focused,
  setFocused,
}) {
  return (
    <div className="form-group">
      <label htmlFor={`register-${name}`}>{label}</label>

      <div
        className={
          focused === name ? "input-wrapper focused" : "input-wrapper"
        }
      >
        <span className="input-icon">{icon}</span>

        <input
          id={`register-${name}`}
          type={type}
          name={name}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
          onFocus={() => setFocused(name)}
          onBlur={() => setFocused("")}
          autoComplete={
            name === "email"
              ? "email"
              : name === "full_name"
                ? "name"
                : name === "phone"
                  ? "tel"
                  : "off"
          }
        />
      </div>
    </div>
  );
}

function SecurityPoint({ icon, title, text }) {
  return (
    <div className="security-point">
      <div className="security-point-icon">{icon}</div>

      <div>
        <strong>{title}</strong>
        <span>{text}</span>
      </div>
    </div>
  );
}