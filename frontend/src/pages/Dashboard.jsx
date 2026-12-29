import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Sidebar from "../components/Sidebar";

import {
  FaShieldAlt,
  FaLock,
  FaUnlock,
  FaFolderOpen,
  FaDesktop,
  FaHistory,
  FaUsb,
  FaArrowRight,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle
} from "react-icons/fa";

import "../styles/dashboard.css";

const API_URL = "https://cipher-core-1.onrender.com/api";

export default function Dashboard() {
  const navigate = useNavigate();

  const [time, setTime] = useState(new Date());
  const [userName, setUserName] = useState("User");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [stats, setStats] = useState({
    files: 0,
    encrypted: 0,
    decrypted: 0,
    devices: 0
  });

  const [encryption, setEncryption] = useState({
    percentage: 0,
    encrypted_files: 0,
    vault_files: 0,
    security_score: "No data"
  });

  const [activities, setActivities] = useState([]);

  /* USER */
  useEffect(() => {
    const savedUser = localStorage.getItem("user");

    if (!savedUser) return;

    try {
      const user = JSON.parse(savedUser);

      setUserName(
        user.full_name ||
        user.name ||
        user.username ||
        "User"
      );
    } catch (err) {
      console.error("Failed to load user:", err);
    }
  }, []);

  /* CLOCK */
  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  /* DASHBOARD API */
  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("access_token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      const response = await fetch(
        `${API_URL}/dashboard/`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      if (response.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("access_token");
        navigate("/login", { replace: true });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load dashboard"
        );
      }

      setStats({
        files: Number(data.stats?.files || 0),
        encrypted: Number(data.stats?.encrypted || 0),
        decrypted: Number(data.stats?.decrypted || 0),
        devices: Number(data.stats?.devices || 0)
      });

      setEncryption({
        percentage: Number(
          data.encryption?.percentage || 0
        ),
        encrypted_files: Number(
          data.encryption?.encrypted_files || 0
        ),
        vault_files: Number(
          data.encryption?.vault_files || 0
        ),
        security_score:
          data.encryption?.security_score ||
          "No data"
      });

      setActivities(
        Array.isArray(data.activities)
          ? data.activities
          : []
      );

    } catch (err) {
      console.error("DASHBOARD ERROR:", err);

      setError(
        err.message ||
        "Unable to load dashboard"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  /* TIME AGO */
  const formatTimeAgo = (dateString) => {
    if (!dateString) return "Unknown";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return "Unknown";
    }

    const difference = Math.floor(
      (Date.now() - date.getTime()) / 1000
    );

    if (difference < 10) return "Just now";

    if (difference < 60) {
      return `${difference} sec ago`;
    }

    const minutes = Math.floor(
      difference / 60
    );

    if (minutes < 60) {
      return `${minutes} min ago`;
    }

    const hours = Math.floor(
      minutes / 60
    );

    if (hours < 24) {
      return `${hours} hour${
        hours !== 1 ? "s" : ""
      } ago`;
    }

    const days = Math.floor(
      hours / 24
    );

    if (days < 30) {
      return `${days} day${
        days !== 1 ? "s" : ""
      } ago`;
    }

    return date.toLocaleDateString();
  };

  /* ACTIVITY ICON */
  const getActivityIcon = (action) => {
    const value = String(
      action || ""
    ).toLowerCase();

    if (value.includes("encrypt")) {
      return <FaLock />;
    }

    if (value.includes("decrypt")) {
      return <FaUnlock />;
    }

    if (
      value.includes("otp") ||
      value.includes("verify")
    ) {
      return <FaShieldAlt />;
    }

    if (value.includes("login")) {
      return <FaCheckCircle />;
    }

    if (value.includes("device")) {
      return <FaDesktop />;
    }

    return <FaHistory />;
  };

  /* ACTIVITY TITLE */
  const getActivityTitle = (action) => {
    if (!action) {
      return "Security activity";
    }

    const value = String(action)
      .replaceAll("_", " ")
      .trim();

    return (
      value.charAt(0).toUpperCase() +
      value.slice(1)
    );
  };

  return (
    <div className="dashboard-layout">

      {/* SIDEBAR */}
      <Sidebar />

      {/* MAIN CONTENT */}
      <main className="dashboard-page">

        {/* HEADER */}
        <header className="dashboard-header dashboard-reveal">

          <div className="dashboard-heading">

            <div className="dashboard-greeting">
              SECURITY CONTROL CENTER
            </div>

            <h1>
              Welcome back,{" "}
              <span>{userName}</span>
            </h1>

            <p>
              Monitor your account, files and
              security activity from one place.
            </p>

          </div>

          <div className="dashboard-time">

            <FaClock />

            <div>
              <strong>
                {time.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </strong>

              <small>
                {time.toLocaleDateString([], {
                  weekday: "long",
                  month: "short",
                  day: "numeric"
                })}
              </small>
            </div>

          </div>

        </header>

        {/* SECURITY STATUS */}
        <section className="security-banner dashboard-reveal">

          <div className="security-pulse">
            <div className="pulse-ring"></div>
            <FaShieldAlt />
          </div>

          <div className="security-banner-text">

            <span>SYSTEM STATUS</span>

            <h2>
              Your account is protected
            </h2>

            <p>
              All core CipherCore security
              services are operating normally.
            </p>

          </div>

          <div className="security-status">
            <FaCheckCircle />
            <span>SECURE</span>
          </div>

        </section>

        {/* ERROR */}
        {error && (
          <div className="dashboard-error">

            <FaExclamationTriangle />

            <span>{error}</span>

            <button onClick={loadDashboard}>
              Try Again
            </button>

          </div>
        )}

        {/* STATISTICS */}
        <section className="dashboard-stats dashboard-reveal">

          <StatCard
            icon={<FaFolderOpen />}
            title="Vault Files"
            value={
              loading ? "..." : stats.files
            }
            subtitle="Stored securely"
            type="green"
          />

          <StatCard
            icon={<FaLock />}
            title="Encrypted"
            value={
              loading
                ? "..."
                : stats.encrypted
            }
            subtitle="Files protected"
            type="blue"
          />

          <StatCard
            icon={<FaUnlock />}
            title="Decrypted"
            value={
              loading
                ? "..."
                : stats.decrypted
            }
            subtitle="Files restored"
            type="purple"
          />

          <StatCard
            icon={<FaDesktop />}
            title="Devices"
            value={
              loading
                ? "..."
                : stats.devices
            }
            subtitle="Known devices"
            type="orange"
          />

        </section>

        {/* MAIN GRID */}
        <section className="dashboard-grid dashboard-reveal">

          {/* QUICK ACTIONS */}
          <div className="dashboard-card quick-actions">

            <div className="card-header">

              <div>
                <h3>Quick Actions</h3>
                <p>
                  Access your security tools
                </p>
              </div>

              <FaShieldAlt />

            </div>

            <div className="action-grid">

              <ActionButton
                icon={<FaLock />}
                title="Encrypt File"
                description="Secure a file"
                onClick={() =>
                  navigate("/encrypt")
                }
              />

              <ActionButton
                icon={<FaUnlock />}
                title="Decrypt File"
                description="Restore a file"
                onClick={() =>
                  navigate("/decrypt")
                }
              />

              <ActionButton
                icon={<FaFolderOpen />}
                title="Open Vault"
                description="Manage files"
                onClick={() =>
                  navigate("/vault")
                }
              />

              <ActionButton
                icon={<FaUsb />}
                title="USB Security"
                description="Manage USB devices"
                onClick={() =>
                  navigate("/usb")
                }
              />

            </div>

          </div>

          {/* RECENT ACTIVITY */}
          <div className="dashboard-card activity-card">

            <div className="card-header">

              <div>
                <h3>Recent Activity</h3>
                <p>
                  Latest security events
                </p>
              </div>

              <FaHistory />

            </div>

            {loading ? (

              <div className="activity-empty">
                <FaClock />
                <strong>
                  Loading activity...
                </strong>
              </div>

            ) : activities.length === 0 ? (

              <div className="activity-empty">

                <FaHistory />

                <strong>
                  No activity found
                </strong>

                <span>
                  Your security activity
                  will appear here.
                </span>

              </div>

            ) : (

              <div className="activity-list">

                {activities
                  .slice(0, 4)
                  .map((activity) => (

                    <Activity
                      key={activity.id}
                      icon={getActivityIcon(
                        activity.action
                      )}
                      title={getActivityTitle(
                        activity.action
                      )}
                      detail={
                        activity.description ||
                        "Security activity"
                      }
                      time={formatTimeAgo(
                        activity.created_at
                      )}
                    />

                  ))}

              </div>

            )}

            <button
              className="view-all-btn"
              onClick={() =>
                navigate("/logs")
              }
            >
              View all activity
              <FaArrowRight />
            </button>

          </div>

        </section>

        {/* BOTTOM GRID */}
        <section className="dashboard-bottom dashboard-reveal">

          {/* ENCRYPTION */}
          <div className="dashboard-card encryption-card">

            <div className="card-header">

              <div>
                <h3>
                  Encryption Overview
                </h3>

                <p>
                  Your file security activity
                </p>
              </div>

              <FaLock />

            </div>

            <div className="encryption-content">

              <div
                className="circle-progress"
                style={{
                  "--progress":
                    `${encryption.percentage}%`
                }}
              >
                <div>

                  <strong>
                    {loading
                      ? "..."
                      : `${encryption.percentage}%`}
                  </strong>

                  <span>
                    Protected
                  </span>

                </div>
              </div>

              <div className="encryption-details">

                <div>
                  <span>
                    Encrypted Files
                  </span>

                  <strong>
                    {loading
                      ? "..."
                      : encryption.encrypted_files}
                  </strong>
                </div>

                <div>
                  <span>
                    Vault Files
                  </span>

                  <strong>
                    {loading
                      ? "..."
                      : encryption.vault_files}
                  </strong>
                </div>

                <div>
                  <span>
                    Security Score
                  </span>

                  <strong className="score">
                    {loading
                      ? "..."
                      : encryption.security_score}
                  </strong>
                </div>

              </div>

            </div>

          </div>

          {/* DEVICE */}
          <div className="dashboard-card device-card">

            <div className="card-header">

              <div>
                <h3>
                  Device Security
                </h3>

                <p>
                  Connected devices
                </p>
              </div>

              <FaDesktop />

            </div>

            <div className="device-status">

              <div className="device-icon">
                <FaDesktop />
              </div>

              <div className="device-info">

                <strong>
                  Current Browser
                </strong>

                <span>
                  Current session
                </span>

              </div>

              <div className="online-dot">
                Online
              </div>

            </div>

            <button
              className="view-all-btn"
              onClick={() =>
                navigate("/devices")
              }
            >
              Manage devices
              <FaArrowRight />
            </button>

          </div>

        </section>

        {/* FOOTER */}
        <footer className="dashboard-footer">

          <span>
            CipherCore Security Suite
          </span>

          <span>
            Protected by CipherCore
          </span>

        </footer>

      </main>

    </div>
  );
}


/* STAT CARD */
function StatCard({
  icon,
  title,
  value,
  subtitle,
  type
}) {
  return (
    <div className={`stat-card ${type}`}>

      <div className="stat-icon">
        {icon}
      </div>

      <div className="stat-info">

        <span>{title}</span>

        <strong>{value}</strong>

        <small>{subtitle}</small>

      </div>

    </div>
  );
}


/* ACTION BUTTON */
function ActionButton({
  icon,
  title,
  description,
  onClick
}) {
  return (
    <button
      className="action-button"
      onClick={onClick}
    >

      <div className="action-icon">
        {icon}
      </div>

      <div className="action-text">

        <strong>{title}</strong>

        <span>{description}</span>

      </div>

      <FaArrowRight />

    </button>
  );
}


/* ACTIVITY */
function Activity({
  icon,
  title,
  detail,
  time
}) {
  return (
    <div className="activity-row">

      <div className="activity-icon">
        {icon}
      </div>

      <div className="activity-info">

        <strong>{title}</strong>

        <span>{detail}</span>

      </div>

      <small>{time}</small>

    </div>
  );
}