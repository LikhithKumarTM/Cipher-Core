
import { useCallback, useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import "../styles/security-history.css";

export default function LoginHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(Date.now());

  // =========================================
  // LIVE TIMER
  // =========================================

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  // =========================================
  // LOAD LOGIN HISTORY
  // =========================================

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("access_token") ||
        localStorage.getItem("jwt_token") ||
        localStorage.getItem("jwt");

      if (!token) {
        throw new Error(
          "Authentication token not found. Please log in again."
        );
      }

      const response = await api.get("/login-history/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = response.data;

      const records =
        data?.history ??
        data?.records ??
        data?.data ??
        [];

      if (!Array.isArray(records)) {
        throw new Error("Invalid login history response.");
      }

      setHistory(records);
    } catch (err) {
      console.error("LOGIN HISTORY ERROR:", err);

      setHistory([]);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load login history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // =========================================
  // DATE PARSER
  // =========================================

  const parseDate = (value) => {
    if (!value) return null;

    let parsed;

    if (typeof value === "string") {
      const normalized = value.trim();

      // Backend UTC timestamps end with Z.
      // Keep that timezone information intact.
      parsed = new Date(
        normalized.includes("T")
          ? normalized
          : normalized.replace(" ", "T")
      );
    } else {
      parsed = new Date(value);
    }

    return Number.isNaN(parsed.getTime())
      ? null
      : parsed;
  };

  // =========================================
  // FORMAT DATE
  // =========================================

  const formatDate = (value) => {
    if (!value) return "—";

    const date = parseDate(value);

    if (!date) return "Invalid date";

    return date.toLocaleString("en-IN", {
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // =========================================
  // FORMAT LOCATION
  // =========================================

  const formatLocation = (value) => {
    if (!value) return "Location unavailable";

    const location = String(value).trim();

    if (
      !location ||
      location.toLowerCase() === "none" ||
      location.toLowerCase() === "null" ||
      location.toLowerCase() === "unavailable"
    ) {
      return "Location unavailable";
    }

    return location;
  };

  // =========================================
  // SESSION DURATION
  // =========================================

  const calculateDuration = (loginTime, logoutTime) => {
    const login = parseDate(loginTime);

    if (!login) return "Duration unavailable";

    const logout = logoutTime
      ? parseDate(logoutTime)
      : new Date(currentTime);

    if (!logout) return "Duration unavailable";

    const difference = Math.max(
      0,
      logout.getTime() - login.getTime()
    );

    const totalMinutes = Math.floor(
      difference / 60000
    );

    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor(
      (totalMinutes % 1440) / 60
    );
    const minutes = totalMinutes % 60;

    const parts = [];

    if (days > 0) {
      parts.push(`${days} ${days === 1 ? "day" : "days"}`);
    }

    if (hours > 0) {
      parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
    }

    if (minutes > 0 || parts.length === 0) {
      parts.push(
        `${minutes} ${minutes === 1 ? "minute" : "minutes"}`
      );
    }

    return parts.join(" ");
  };

  // =========================================
  // SESSION STATUS
  // =========================================

  const isSessionActive = (item) => {
    return !item.logout_time;
  };

  // =========================================
  // UI
  // =========================================

  return (
    <>
      <Sidebar />

      <main className="security-page login-history-premium">

        {/* HEADER */}

        <div className="security-header login-history-header">
          <div>
            <div className="security-title">
              <span className="security-title-icon login-history-clock">
                🕐
              </span>

              <div>
                <h1>Login History</h1>
                <p>
                  Monitor when and where your CipherCore
                  account was accessed.
                </p>
              </div>
            </div>
          </div>

          <button
            className="refresh-security login-history-refresh"
            onClick={loadHistory}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="lh-spin">⟳</span>
                Loading...
              </>
            ) : (
              <>↻ Refresh</>
            )}
          </button>
        </div>

        {/* SESSION CARD */}

        <div className="security-card login-history-card">
          <div className="security-card-header login-history-card-header">
            <div>
              <h2>Account Sessions</h2>
              <p>
                Recent login, logout and session duration
              </p>
            </div>

            <span className="record-count">
              {history.length} records
            </span>
          </div>

          {/* LOADING */}

          {loading && (
            <div className="security-empty login-history-loading">
              <span className="lh-loader">⟳</span>
              <h3>Loading history...</h3>
              <p>Fetching your account sessions</p>
            </div>
          )}

          {/* ERROR */}

          {!loading && error && (
            <div className="security-error">
              ❌ {error}

              <button
                onClick={loadHistory}
                style={{ marginLeft: "10px" }}
              >
                Retry
              </button>
            </div>
          )}

          {/* EMPTY */}

          {!loading && !error && history.length === 0 && (
            <div className="security-empty">
              <span>🕐</span>
              <h3>No login history</h3>
              <p>
                Your account login activity will appear here.
              </p>
            </div>
          )}

          {/* RECORDS */}

          {!loading && !error && history.length > 0 && (
            <div className="history-list login-history-list">
              {history.map((item, index) => {
                const active = isSessionActive(item);

                const duration = calculateDuration(
                  item.login_time,
                  item.logout_time
                );

                const loginLocation = formatLocation(
                  item.login_location || item.location
                );

                const logoutLocation = active
                  ? "Not logged out"
                  : formatLocation(item.logout_location);

                return (
                  <div
                    className={`history-item login-history-item ${
                      active
                        ? "login-session-active"
                        : "login-session-completed"
                    }`}
                    key={item.id || index}
                    style={{
                      animationDelay: `${index * 70}ms`,
                    }}
                  >
                    {/* ICON */}

                    <div className="history-icon login-history-icon">
                      {active ? "🔑" : "🚪"}
                    </div>

                    {/* DETAILS */}

                    <div className="history-main login-history-main">
                      <div className="history-top login-history-top">
                        <h3>
                          {active
                            ? "Active Login Session"
                            : "Completed Login Session"}
                        </h3>

                        <span
                          className={`history-status login-history-status ${
                            active
                              ? "login-status-active"
                              : "login-status-completed"
                          }`}
                        >
                          {active ? "● Active" : "Logged out"}
                        </span>
                      </div>

                      {/* SESSION DETAILS */}

                      <div className="history-details login-history-details">

                        <span className="login-detail-chip">
                          🕐 Login Date & Time:{" "}
                          {formatDate(item.login_time)}
                        </span>

                        <span className="login-detail-chip">
                          📍 Login Location: {loginLocation}
                        </span>

                        <span className="login-detail-chip">
                          🚪 Logout Date & Time:{" "}
                          {item.logout_time
                            ? formatDate(item.logout_time)
                            : "Still active"}
                        </span>

                        <span className="login-detail-chip">
                          📍 Logout Location: {logoutLocation}
                        </span>

                        <span
                          className={`login-duration-chip ${
                            active
                              ? "login-duration-live"
                              : "login-duration-complete"
                          }`}
                        >
                          ⏱ Duration: {duration}
                        </span>
                      </div>

                      {/* SESSION INDICATOR */}

                      <div
                        className={`login-session-indicator ${
                          active
                            ? "login-indicator-live"
                            : "login-indicator-ended"
                        }`}
                      >
                        <span className="login-indicator-dot" />

                        {active
                          ? "This session has not recorded a logout yet."
                          : "Session ended successfully."}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* ANIMATIONS */}

      <style>{`
        .login-history-premium {
          position: relative;
          isolation: isolate;
        }

        .login-history-header {
          animation: lhHeaderEnter .65s ease both;
        }

        .login-history-clock {
          animation: lhClockFloat 4s ease-in-out infinite;
        }

        .login-history-card {
          animation: lhCardEnter .75s cubic-bezier(.2,.8,.2,1) both;
          overflow: hidden;
        }

        .login-history-card-header {
          position: relative;
        }

        .login-history-card-header::after {
          content: "";
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(124,77,255,.25),
            transparent
          );
        }

        .login-history-item {
          position: relative;
          overflow: hidden;
          animation: lhItemEnter .55s cubic-bezier(.2,.8,.2,1) both;
          transition:
            background .3s ease,
            transform .3s ease,
            box-shadow .3s ease;
        }

        .login-history-item:hover {
          background: rgba(124,77,255,.025);
          transform: translateY(-3px);
        }

        .login-history-item::before {
          content: "";
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          opacity: 0;
          transform: scaleY(.4);
          transition: opacity .35s ease, transform .35s ease;
        }

        .login-session-active::before {
          background: linear-gradient(180deg,#19b88a,#6de0bc);
          opacity: 1;
          transform: scaleY(1);
        }

        .login-session-completed:hover::before {
          background: linear-gradient(180deg,#7747ff,#b54cff);
          opacity: 1;
          transform: scaleY(1);
        }

        .login-history-icon {
          transition: transform .35s ease, box-shadow .35s ease;
        }

        .login-history-item:hover .login-history-icon {
          transform: translateY(-3px) scale(1.04);
          box-shadow: 0 12px 30px rgba(124,77,255,.12);
        }

        .login-history-details {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }

        .login-detail-chip {
          display: inline-flex;
          align-items: center;
          padding: 8px 11px;
          border: 1px solid rgba(124,77,255,.10);
          border-radius: 12px;
          background: rgba(124,77,255,.035);
          transition: transform .25s ease, border-color .25s ease;
        }

        .login-detail-chip:hover {
          transform: translateY(-2px);
          border-color: rgba(124,77,255,.20);
        }

        .login-duration-chip {
          display: inline-flex;
          align-items: center;
          padding: 8px 12px;
          border-radius: 12px;
          font-weight: 700;
          transition: transform .3s ease;
        }

        .login-duration-chip:hover {
          transform: translateY(-2px);
        }

        .login-duration-complete {
          color: #6841e8;
          background: rgba(124,77,255,.08);
          border: 1px solid rgba(124,77,255,.16);
        }

        .login-duration-live {
          color: #0e9c74;
          background: rgba(23,184,137,.09);
          border: 1px solid rgba(23,184,137,.18);
        }

        .login-session-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 15px;
          font-size: 11px;
          font-weight: 600;
        }

        .login-indicator-live {
          color: #12a57a;
        }

        .login-indicator-ended {
          color: #8e85a4;
        }

        .login-indicator-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          display: inline-block;
        }

        .login-indicator-live .login-indicator-dot {
          background: #17b889;
          box-shadow: 0 0 10px rgba(23,184,137,.5);
          animation: lhPulse 2s infinite;
        }

        .login-indicator-ended .login-indicator-dot {
          background: #9388ab;
        }

        .login-status-active {
          color: #0ca77b !important;
          background: rgba(23,184,137,.09) !important;
        }

        .login-status-completed {
          color: #7451e8 !important;
        }

        .login-history-refresh {
          transition: transform .25s ease;
        }

        .login-history-refresh:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .lh-spin,
        .lh-loader {
          display: inline-block;
          animation: lhRotate 1s linear infinite;
        }

        .lh-loader {
          font-size: 32px;
        }

        .login-history-details > * {
          animation: lhChipReveal .55s cubic-bezier(.2,.8,.2,1) both;
        }

        .login-history-details > :nth-child(1) { animation-delay: .08s; }
        .login-history-details > :nth-child(2) { animation-delay: .14s; }
        .login-history-details > :nth-child(3) { animation-delay: .20s; }
        .login-history-details > :nth-child(4) { animation-delay: .26s; }
        .login-history-details > :nth-child(5) { animation-delay: .32s; }

        .login-session-active .login-history-icon {
          animation: lhKeyPulse 3s ease-in-out infinite;
        }

        .login-session-active .login-status-active {
          animation: lhStatusGlow 2.6s ease-in-out infinite;
        }

        @keyframes lhHeaderEnter {
          from { opacity: 0; transform: translateY(-15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes lhCardEnter {
          from { opacity: 0; transform: translateY(25px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes lhItemEnter {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes lhClockFloat {
          0%,100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }

        @keyframes lhPulse {
          0%,100% { opacity: 1; transform: scale(1); }
          50% { opacity: .5; transform: scale(.8); }
        }

        @keyframes lhRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes lhChipReveal {
          from { opacity: 0; transform: translateY(10px) scale(.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes lhKeyPulse {
          0%,100% { filter: drop-shadow(0 0 0 rgba(23,184,137,0)); }
          50% { filter: drop-shadow(0 0 8px rgba(23,184,137,.25)); }
        }

        @keyframes lhStatusGlow {
          0%,100% { box-shadow: 0 0 0 rgba(23,184,137,0); }
          50% { box-shadow: 0 0 12px rgba(23,184,137,.12); }
        }

        @media (prefers-reduced-motion: reduce) {
          .login-history-premium *,
          .login-history-premium *::before,
          .login-history-premium *::after {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </>
  );
}
