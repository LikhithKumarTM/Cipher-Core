import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import "../styles/settings.css";

import {
  FaUser,
  FaShieldAlt,
  FaBell,
  FaDesktop,
  FaUsb,
  FaLock,
  FaEye,
  FaSignOutAlt,
  FaKey,
  FaChevronRight,
  FaCheckCircle,
  FaHistory,
  FaTimes,
  FaSpinner,
} from "react-icons/fa";

export default function Settings() {
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState("profile");

  const [notifications, setNotifications] = useState({
    login: true,
    encryption: true,
    usb: true,
    security: true,
  });

  const [usbProtection, setUsbProtection] = useState(true);
  const [sessionProtection, setSessionProtection] = useState(true);

  // CHANGE PASSWORD STATES
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  // =========================================
  // SETTINGS MENU
  // =========================================

  const sections = [
    {
      id: "profile",
      name: "Profile",
      icon: <FaUser />,
      description: "Manage your account information",
    },
    {
      id: "security",
      name: "Security",
      icon: <FaShieldAlt />,
      description: "Password, login & device security",
    },
    {
      id: "notifications",
      name: "Notifications",
      icon: <FaBell />,
      description: "Control security notifications",
    },
    {
      id: "usb",
      name: "USB Security",
      icon: <FaUsb />,
      description: "Control USB protection",
    },
    {
      id: "privacy",
      name: "Privacy",
      icon: <FaEye />,
      description: "Manage privacy preferences",
    },
  ];

  // =========================================
  // LOGOUT ALL DEVICES
  // =========================================

  const handleLogoutAll = () => {
    const confirmed = window.confirm(
      "Are you sure you want to sign out from all devices?"
    );

    if (!confirmed) return;

    alert("All other sessions have been signed out.");
  };

  // =========================================
  // OPEN PASSWORD MODAL
  // =========================================

  const openPasswordModal = () => {
    setPasswordError("");
    setPasswordMessage("");

    setPasswordForm({
      current_password: "",
      new_password: "",
      confirm_password: "",
    });

    setShowPasswordModal(true);
  };

  // =========================================
  // CLOSE PASSWORD MODAL
  // =========================================

  const closePasswordModal = () => {
    if (passwordLoading) return;

    setShowPasswordModal(false);
    setPasswordError("");
    setPasswordMessage("");

    setPasswordForm({
      current_password: "",
      new_password: "",
      confirm_password: "",
    });
  };

  // =========================================
  // CHANGE PASSWORD
  // =========================================

  const handleChangePassword = async (e) => {
    e.preventDefault();

    setPasswordError("");
    setPasswordMessage("");

    const {
      current_password,
      new_password,
      confirm_password,
    } = passwordForm;

    if (!current_password || !new_password || !confirm_password) {
      setPasswordError("Please fill in all fields.");
      return;
    }

    if (new_password !== confirm_password) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (
      new_password.length < 8 ||
      !/[A-Za-z]/.test(new_password) ||
      !/[0-9]/.test(new_password)
    ) {
      setPasswordError(
        "Password must contain at least 8 characters, one letter and one number."
      );
      return;
    }

    if (current_password === new_password) {
      setPasswordError(
        "Your new password must be different from your current password."
      );
      return;
    }

    try {
      setPasswordLoading(true);

      // Support common token-storage names.
      const tokenKeys = [
        "access_token",
        "token",
        "accessToken",
        "jwt",
      ];

      let token = null;

      for (const key of tokenKeys) {
        const storedToken = localStorage.getItem(key);

        if (storedToken) {
          token = storedToken;
          break;
        }
      }

      if (!token) {
        throw new Error(
          "Your login session was not found. Please log in again."
        );
      }

      const response = await fetch(
        "https://cipher-core-1.onrender.com/api/auth/change-password",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            current_password,
            new_password,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            "Unable to change password."
        );
      }

      setPasswordMessage(
        data.message || "Password changed successfully!"
      );

      setPasswordForm({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });

      window.setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordMessage("");
      }, 1500);
    } catch (error) {
      setPasswordError(
        error.message || "Password change failed."
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  // =========================================
  // MAIN UI
  // =========================================

  return (
    <div className="settings-layout">
      <Sidebar />

      <main className="settings-page">
        {/* HEADER */}

        <div className="settings-header">
          <div className="settings-title-row">
            <div className="settings-title-icon">
              <FaShieldAlt />
            </div>

            <div>
              <h1>Settings</h1>

              <p>
                Manage your CipherCore account,
                security and preferences.
              </p>
            </div>
          </div>
        </div>

        {/* SETTINGS CONTAINER */}

        <div className="settings-container">
          {/* SETTINGS MENU */}

          <aside className="settings-menu">
            <div className="settings-menu-title">
              SETTINGS
            </div>

            {sections.map((section) => (
              <button
                key={section.id}
                className={
                  activeSection === section.id
                    ? "settings-menu-item active"
                    : "settings-menu-item"
                }
                onClick={() =>
                  setActiveSection(section.id)
                }
              >
                <div className="settings-menu-icon">
                  {section.icon}
                </div>

                <div className="settings-menu-text">
                  <strong>{section.name}</strong>
                  <span>{section.description}</span>
                </div>

                <FaChevronRight className="settings-arrow" />
              </button>
            ))}

            <div className="settings-menu-divider" />

            <button
              className="settings-logout-all"
              onClick={handleLogoutAll}
            >
              <FaSignOutAlt />

              <span>Sign out all devices</span>
            </button>
          </aside>

          {/* CONTENT */}

          <section className="settings-content">
            {/* PROFILE */}

            {activeSection === "profile" && (
              <div className="settings-section">
                <div className="section-heading">
                  <div className="section-heading-icon">
                    <FaUser />
                  </div>

                  <div>
                    <h2>Profile</h2>

                    <p>
                      Manage your personal account
                      information.
                    </p>
                  </div>
                </div>

                <div className="profile-card">
                  <div className="profile-avatar">
                    <FaUser />
                  </div>

                  <div className="profile-info">
                    <h3>CipherCore User</h3>

                    <p>Your account profile</p>

                    <span className="verified-badge">
                      <FaCheckCircle />
                      Verified Account
                    </span>
                  </div>

                  <button className="secondary-btn">
                    Edit Profile
                  </button>
                </div>

                <div className="form-grid">
                  <div className="setting-field">
                    <label>Full Name</label>

                    <input
                      type="text"
                      placeholder="Your full name"
                    />
                  </div>

                  <div className="setting-field">
                    <label>Email Address</label>

                    <input
                      type="email"
                      placeholder="your@email.com"
                    />
                  </div>

                  <div className="setting-field">
                    <label>Phone Number</label>

                    <input
                      type="text"
                      placeholder="+91 XXXXX XXXXX"
                    />
                  </div>

                  <div className="setting-field">
                    <label>Account Status</label>

                    <div className="status-input">
                      <FaCheckCircle />
                      Account Verified
                    </div>
                  </div>
                </div>

                <div className="save-row">
                  <button className="primary-settings-btn">
                    Save Changes
                  </button>
                </div>
              </div>
            )}

            {/* SECURITY */}

            {activeSection === "security" && (
              <div className="settings-section">
                <div className="section-heading">
                  <div className="section-heading-icon">
                    <FaShieldAlt />
                  </div>

                  <div>
                    <h2>Security</h2>

                    <p>
                      Manage password, login activity
                      and device security.
                    </p>
                  </div>
                </div>

                {/* SECURITY STATUS */}

                <div className="security-status-card">
                  <div className="security-status-icon">
                    <FaShieldAlt />
                  </div>

                  <div>
                    <strong>Account Security</strong>

                    <p>
                      Your CipherCore account is protected.
                    </p>
                  </div>

                  <span>Protected</span>
                </div>

                {/* CHANGE PASSWORD */}

                <div className="setting-option">
                  <div className="option-icon">
                    <FaKey />
                  </div>

                  <div className="option-content">
                    <strong>Change Password</strong>

                    <p>
                      Update your CipherCore account password.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="outline-btn"
                    onClick={openPasswordModal}
                  >
                    Change
                  </button>
                </div>

                {/* OTP */}

                <div className="setting-option">
                  <div className="option-icon">
                    <FaLock />
                  </div>

                  <div className="option-content">
                    <strong>OTP Verification</strong>

                    <p>
                      OTP verification protects sensitive
                      operations.
                    </p>
                  </div>

                  <span className="enabled-label">
                    Enabled
                  </span>
                </div>

                {/* LOGIN HISTORY */}

                <div className="setting-option">
                  <div className="option-icon">
                    <FaHistory />
                  </div>

                  <div className="option-content">
                    <strong>Login History</strong>

                    <p>
                      View successful and failed login
                      attempts on your account.
                    </p>
                  </div>

                  <button
                    className="outline-btn"
                    onClick={() =>
                      navigate("/login-history")
                    }
                  >
                    View
                  </button>
                </div>

                {/* DEVICE HISTORY */}

                <div className="setting-option">
                  <div className="option-icon">
                    <FaDesktop />
                  </div>

                  <div className="option-content">
                    <strong>Device History</strong>

                    <p>
                      View devices that have accessed
                      your CipherCore account.
                    </p>
                  </div>

                  <button
                    className="outline-btn"
                    onClick={() =>
                      navigate("/devices")
                    }
                  >
                    View
                  </button>
                </div>

                {/* SESSION PROTECTION */}

                <div className="setting-option">
                  <div className="option-icon">
                    <FaDesktop />
                  </div>

                  <div className="option-content">
                    <strong>Session Protection</strong>

                    <p>
                      Protect your active account sessions.
                    </p>
                  </div>

                  <Toggle
                    checked={sessionProtection}
                    onChange={() =>
                      setSessionProtection(
                        !sessionProtection
                      )
                    }
                  />
                </div>

                {/* SIGN OUT ALL */}

                <div className="setting-option danger-option">
                  <div className="option-icon danger-icon">
                    <FaSignOutAlt />
                  </div>

                  <div className="option-content">
                    <strong>
                      Sign Out All Devices
                    </strong>

                    <p>
                      End all active sessions except
                      this current device.
                    </p>
                  </div>

                  <button
                    className="danger-btn"
                    onClick={handleLogoutAll}
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            {/* NOTIFICATIONS */}

            {activeSection === "notifications" && (
              <div className="settings-section">
                <div className="section-heading">
                  <div className="section-heading-icon">
                    <FaBell />
                  </div>

                  <div>
                    <h2>Notifications</h2>

                    <p>
                      Choose which security events
                      you want to receive.
                    </p>
                  </div>
                </div>

                <NotificationRow
                  title="Login Alerts"
                  description="Receive alerts when your account is accessed."
                  checked={notifications.login}
                  onChange={() =>
                    setNotifications({
                      ...notifications,
                      login: !notifications.login,
                    })
                  }
                />

                <NotificationRow
                  title="Encryption Activity"
                  description="Get notifications for encryption and decryption events."
                  checked={notifications.encryption}
                  onChange={() =>
                    setNotifications({
                      ...notifications,
                      encryption: !notifications.encryption,
                    })
                  }
                />

                <NotificationRow
                  title="USB Alerts"
                  description="Receive notifications when a USB device is detected."
                  checked={notifications.usb}
                  onChange={() =>
                    setNotifications({
                      ...notifications,
                      usb: !notifications.usb,
                    })
                  }
                />

                <NotificationRow
                  title="Security Alerts"
                  description="Receive important security warnings."
                  checked={notifications.security}
                  onChange={() =>
                    setNotifications({
                      ...notifications,
                      security: !notifications.security,
                    })
                  }
                />
              </div>
            )}

            {/* USB SECURITY */}

            {activeSection === "usb" && (
              <div className="settings-section">
                <div className="section-heading">
                  <div className="section-heading-icon">
                    <FaUsb />
                  </div>

                  <div>
                    <h2>USB Security</h2>

                    <p>
                      Control removable device protection.
                    </p>
                  </div>
                </div>

                <div className="security-status-card">
                  <div className="security-status-icon">
                    <FaUsb />
                  </div>

                  <div>
                    <strong>USB Protection</strong>

                    <p>
                      Monitor USB devices connected
                      to this system.
                    </p>
                  </div>

                  <Toggle
                    checked={usbProtection}
                    onChange={() =>
                      setUsbProtection(!usbProtection)
                    }
                  />
                </div>

                <div className="setting-option">
                  <div className="option-icon">
                    <FaUsb />
                  </div>

                  <div className="option-content">
                    <strong>USB Device History</strong>

                    <p>
                      View previously detected USB devices.
                    </p>
                  </div>

                  <button
                    className="outline-btn"
                    onClick={() => navigate("/usb")}
                  >
                    View
                  </button>
                </div>
              </div>
            )}

            {/* PRIVACY */}

            {activeSection === "privacy" && (
              <div className="settings-section">
                <div className="section-heading">
                  <div className="section-heading-icon">
                    <FaEye />
                  </div>

                  <div>
                    <h2>Privacy</h2>

                    <p>
                      Control how CipherCore handles
                      your security information.
                    </p>
                  </div>
                </div>

                <div className="setting-option">
                  <div className="option-icon">
                    <FaEye />
                  </div>

                  <div className="option-content">
                    <strong>Activity Logging</strong>

                    <p>
                      CipherCore records security events
                      for audit and monitoring.
                    </p>
                  </div>

                  <span className="enabled-label">
                    Enabled
                  </span>
                </div>

                <div className="setting-option">
                  <div className="option-icon">
                    <FaHistory />
                  </div>

                  <div className="option-content">
                    <strong>Security Logs</strong>

                    <p>
                      Review encryption, login and
                      security activity.
                    </p>
                  </div>

                  <button
                    className="outline-btn"
                    onClick={() => navigate("/logs")}
                  >
                    View Logs
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* FOOTER */}

        <div className="settings-footer">
          <span>CipherCore Security Suite</span>
          <span>Account Settings</span>
        </div>
      </main>

      {/* =========================================
          CHANGE PASSWORD MODAL
      ========================================= */}

      {showPasswordModal && (
        <div
          className="cc-password-overlay"
          onClick={closePasswordModal}
        >
          <div
            className="cc-password-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}

            <div className="cc-password-header">
              <div className="cc-password-icon">
                <FaKey />
              </div>

              <div className="cc-password-heading">
                <h2>Change Password</h2>

                <p>
                  Secure your CipherCore account
                </p>
              </div>

              <button
                type="button"
                className="cc-password-close"
                onClick={closePasswordModal}
                disabled={passwordLoading}
                aria-label="Close password modal"
              >
                <FaTimes />
              </button>
            </div>

            {/* SECURITY INFO */}

            <div className="cc-password-info">
              <FaShieldAlt />

              <span>
                Your password is securely updated
                after verification.
              </span>
            </div>

            {/* FORM */}

            <form
              className="cc-password-form"
              onSubmit={handleChangePassword}
            >
              <div className="cc-password-field">
                <label htmlFor="currentPassword">
                  Current Password
                </label>

                <input
                  id="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter current password"
                  value={
                    passwordForm.current_password
                  }
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      current_password: e.target.value,
                    })
                  }
                />
              </div>

              <div className="cc-password-field">
                <label htmlFor="newPassword">
                  New Password
                </label>

                <input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Enter new password"
                  value={passwordForm.new_password}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      new_password: e.target.value,
                    })
                  }
                />

                <span className="cc-password-hint">
                  At least 8 characters, including a letter
                  and a number.
                </span>
              </div>

              <div className="cc-password-field">
                <label htmlFor="confirmPassword">
                  Confirm New Password
                </label>

                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={
                    passwordForm.confirm_password
                  }
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      confirm_password: e.target.value,
                    })
                  }
                />
              </div>

              {/* ERROR */}

              {passwordError && (
                <div className="cc-password-error">
                  <span className="cc-message-icon">
                    !
                  </span>

                  <span>{passwordError}</span>
                </div>
              )}

              {/* SUCCESS */}

              {passwordMessage && (
                <div className="cc-password-success">
                  <FaCheckCircle />

                  <span>{passwordMessage}</span>
                </div>
              )}

              {/* BUTTONS */}

              <div className="cc-password-actions">
                <button
                  type="button"
                  className="cc-password-cancel"
                  onClick={closePasswordModal}
                  disabled={passwordLoading}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="cc-password-submit"
                  disabled={passwordLoading}
                >
                  {passwordLoading ? (
                    <>
                      <FaSpinner className="cc-spinner" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <FaKey />
                      Update Password
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* FOOTER */}

            <div className="cc-password-footer">
              <FaShieldAlt />

              CipherCore Secure Account Protection
            </div>
          </div>
        </div>
      )}

      {/* =========================================
          PREMIUM MODAL ANIMATION
      ========================================= */}

      <style>{`
        .cc-password-overlay {
          position: fixed;
          inset: 0;
          z-index: 999999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(24, 15, 45, 0.52);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          animation: ccOverlayEnter 0.25s ease;
        }

        .cc-password-modal {
          width: 100%;
          max-width: 480px;
          max-height: 90vh;
          overflow-y: auto;
          padding: 30px;
          border-radius: 25px;
          background: #ffffff;
          border: 1px solid rgba(124, 77, 255, 0.15);
          box-shadow:
            0 35px 100px rgba(38, 20, 90, 0.30),
            0 0 50px rgba(124, 77, 255, 0.10);
          animation: ccModalEnter 0.4s cubic-bezier(.2,.8,.2,1);
        }

        .cc-password-header {
          display: flex;
          align-items: center;
          gap: 15px;
          margin-bottom: 22px;
        }

        .cc-password-icon {
          width: 58px;
          height: 58px;
          min-width: 58px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 18px;
          color: white;
          font-size: 23px;
          background: linear-gradient(135deg, #7045ff, #a33dff);
          box-shadow: 0 10px 28px rgba(112, 69, 255, 0.28);
          animation: ccIconPulse 3s infinite;
        }

        .cc-password-heading {
          flex: 1;
        }

        .cc-password-heading h2 {
          margin: 0;
          color: #19142c;
          font-size: 23px;
          font-weight: 800;
        }

        .cc-password-heading p {
          margin: 5px 0 0;
          color: #89819d;
          font-size: 13px;
        }

        .cc-password-close {
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          border-radius: 10px;
          background: #f5f2fb;
          color: #817795;
          cursor: pointer;
          transition: .25s;
        }

        .cc-password-close:hover {
          background: #eee6ff;
          color: #7045ff;
          transform: rotate(90deg);
        }

        .cc-password-info {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 13px 15px;
          margin-bottom: 24px;
          border-radius: 13px;
          color: #139b76;
          background: linear-gradient(135deg, #edfbf6, #f7fcff);
          border: 1px solid #d4f2e8;
          font-size: 13px;
        }

        .cc-password-info svg {
          font-size: 17px;
          flex-shrink: 0;
        }

        .cc-password-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .cc-password-field {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .cc-password-field label {
          color: #302849;
          font-size: 13px;
          font-weight: 700;
        }

        .cc-password-field input {
          width: 100%;
          box-sizing: border-box;
          padding: 14px 16px;
          border-radius: 13px;
          border: 1px solid #e5defa;
          background: #faf9ff;
          color: #241d3a;
          font-size: 14px;
          outline: none;
          transition:
            border .25s,
            box-shadow .25s,
            transform .25s;
        }

        .cc-password-field input:focus {
          border-color: #7848ff;
          box-shadow: 0 0 0 4px rgba(120,72,255,.10);
          transform: translateY(-1px);
        }

        .cc-password-field input::placeholder {
          color: #aaa2bd;
        }

        .cc-password-hint {
          color: #958ba9;
          font-size: 11px;
        }

        .cc-password-error,
        .cc-password-success {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 13px 14px;
          border-radius: 13px;
          font-size: 13px;
          font-weight: 600;
          animation: ccMessageEnter .3s ease;
        }

        .cc-password-error {
          color: #d8315b;
          background: #fff0f4;
          border: 1px solid #ffd4df;
        }

        .cc-message-icon {
          width: 20px;
          height: 20px;
          min-width: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          color: white;
          background: #f04470;
          font-weight: 800;
        }

        .cc-password-success {
          color: #0c9a70;
          background: #eafaf5;
          border: 1px solid #c8f0e2;
        }

        .cc-password-actions {
          display: flex;
          gap: 12px;
          margin-top: 5px;
        }

        .cc-password-actions button {
          flex: 1;
          min-height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border-radius: 13px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition:
            transform .25s,
            box-shadow .25s,
            opacity .25s;
        }

        .cc-password-cancel {
          color: #716782;
          background: #f6f3fc;
          border: 1px solid #e6def7;
        }

        .cc-password-submit {
          color: white;
          border: none;
          background: linear-gradient(135deg, #7045ff, #a33dff);
          box-shadow: 0 8px 20px rgba(112,69,255,.22);
        }

        .cc-password-actions button:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .cc-password-submit:hover:not(:disabled) {
          box-shadow: 0 12px 28px rgba(112,69,255,.32);
        }

        .cc-password-actions button:disabled {
          opacity: .65;
          cursor: not-allowed;
        }

        .cc-password-footer {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 23px;
          padding-top: 18px;
          border-top: 1px solid #f0ebf8;
          color: #9990aa;
          font-size: 11px;
        }

        .cc-password-footer svg {
          color: #7950ff;
        }

        .cc-spinner {
          animation: ccSpin 1s linear infinite;
        }

        @keyframes ccOverlayEnter {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes ccModalEnter {
          from {
            opacity: 0;
            transform: translateY(35px) scale(.94);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes ccIconPulse {
          0%,100% {
            box-shadow: 0 10px 28px rgba(112,69,255,.25);
          }
          50% {
            box-shadow: 0 10px 35px rgba(163,61,255,.45);
          }
        }

        @keyframes ccMessageEnter {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes ccSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @media (max-width: 500px) {
          .cc-password-modal {
            padding: 22px;
            border-radius: 20px;
          }

          .cc-password-actions {
            flex-direction: column-reverse;
          }

          .cc-password-heading h2 {
            font-size: 19px;
          }
        }
      `}</style>
    </div>
  );
}

// =========================================
// NOTIFICATION ROW
// =========================================

function NotificationRow({
  title,
  description,
  checked,
  onChange,
}) {
  return (
    <div className="setting-option">
      <div className="option-content">
        <strong>{title}</strong>
        <p>{description}</p>
      </div>

      <Toggle
        checked={checked}
        onChange={onChange}
      />
    </div>
  );
}

// =========================================
// TOGGLE
// =========================================

function Toggle({
  checked,
  onChange,
}) {
  return (
    <button
      type="button"
      className={
        checked
          ? "toggle active"
          : "toggle"
      }
      onClick={onChange}
      aria-label="Toggle setting"
    >
      <span />
    </button>
  );
}