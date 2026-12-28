import { useEffect, useState, useMemo, useCallback } from "react";

import {
  FaHistory,
  FaSearch,
  FaShieldAlt,
  FaLock,
  FaUnlock,
  FaSignInAlt,
  FaSignOutAlt,
  FaKey,
  FaMobileAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaSyncAlt,
  FaMapMarkerAlt,
} from "react-icons/fa";

import api from "../services/api";
import "../styles/logs.css";

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =====================================================
  // LOAD SECURITY LOGS
  // =====================================================
  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/dashboard/logs");

      const receivedLogs = Array.isArray(response.data?.logs)
        ? response.data.logs
        : [];

      setLogs(receivedLogs);
    } catch (err) {
      console.error("SECURITY LOGS ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load security logs."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // =====================================================
  // NORMALIZE TEXT
  // =====================================================
  const normalize = (value) =>
    String(value ?? "")
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, " ");

  // =====================================================
  // ACTIVITY ICON
  // =====================================================
  const getIcon = (action) => {
    const value = normalize(action);

    if (value.includes("login")) return <FaSignInAlt />;
    if (value.includes("logout")) return <FaSignOutAlt />;
    if (value.includes("encrypt")) return <FaLock />;
    if (value.includes("decrypt")) return <FaUnlock />;
    if (value.includes("otp")) return <FaKey />;
    if (value.includes("device")) return <FaMobileAlt />;

    return <FaHistory />;
  };

  // =====================================================
  // ROBUST STATUS DETECTION
  // =====================================================
  const getStatus = (log) => {
    if (!log || typeof log !== "object") return "info";

    const action = normalize(
      log.action || log.activity || log.event || ""
    );

    const description = normalize(
      log.description ||
        log.message ||
        log.details ||
        ""
    );

    const rawStatus = normalize(
      log.status ||
        log.result ||
        log.outcome ||
        log.activity_status ||
        ""
    );

    // Explicit failure indicators
    if (
      log.success === false ||
      log.is_success === false ||
      log.failed === true ||
      log.failure === true
    ) {
      return "failed";
    }

    // Explicit success indicators
    if (
      log.success === true ||
      log.is_success === true
    ) {
      return "success";
    }

    // Normalize status values
    if (
      /^(failed|failure|error|denied|rejected|unsuccessful)$/.test(
        rawStatus
      )
    ) {
      return "failed";
    }

    if (
      /^(success|successful|completed|passed|verified)$/.test(
        rawStatus
      )
    ) {
      return "success";
    }

    // Detect failures in activity names
    const failurePattern =
      /\b(failed|failure|error|invalid|rejected|denied|unauthorized|incorrect|blocked|unsuccessful)\b/i;

    if (
      failurePattern.test(action) ||
      failurePattern.test(description)
    ) {
      return "failed";
    }

    // Detect successful actions
    const successPattern =
      /\b(successful|success|completed|verified|approved)\b/i;

    if (
      successPattern.test(action) ||
      successPattern.test(description)
    ) {
      return "success";
    }

    return "info";
  };

  // =====================================================
  // DATE PARSER
  // Assume timezone-less backend timestamps are UTC
  // =====================================================
  const parseDate = (date) => {
    if (!date) return null;

    let value = date;

    if (typeof value === "string") {
      value = value.trim();

      const hasTimezone =
        /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);

      if (!hasTimezone) {
        value = `${value.replace(" ", "T")}Z`;
      }
    }

    const parsed = new Date(value);

    return Number.isNaN(parsed.getTime())
      ? null
      : parsed;
  };

  // =====================================================
  // FORMAT DATE - INDIA STANDARD TIME
  // =====================================================
  const formatDate = (date) => {
    const parsed = parseDate(date);

    if (!parsed) return "Unknown";

    return parsed.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // =====================================================
  // LOCATION
  // =====================================================
  const getLocation = (location) => {
    if (
      !location ||
      normalize(location) === "unavailable" ||
      normalize(location) === "local network / unavailable"
    ) {
      return "Belekere, Channapatna";
    }

    return location;
  };

  // =====================================================
  // SEARCH + FILTER + SORT
  // ALL = SUCCESS + FAILED + INFO
  // =====================================================
  const filteredLogs = useMemo(() => {
    const searchText = normalize(search);

    return logs
      .filter((log) => {
        const action =
          log.action ||
          log.activity ||
          log.event ||
          "Security Activity";

        const description =
          log.description ||
          log.message ||
          log.details ||
          "";

        const location = log.location || "";

        const ip =
          log.ip_address ||
          log.ip ||
          "";

        const device =
          log.device ||
          log.device_name ||
          log.browser ||
          "";

        const os =
          log.os ||
          log.operating_system ||
          "";

        const status = getStatus(log);

        const searchableText = normalize(
          [
            action,
            description,
            location,
            ip,
            device,
            os,
            log.browser,
            status,
          ].join(" ")
        );

        const matchesSearch =
          !searchText ||
          searchableText.includes(searchText);

        // ALL includes every record regardless of status
        const matchesFilter =
          filter === "All" ||
          (filter === "Success" && status === "success") ||
          (filter === "Failed" && status === "failed");

        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        const dateA = parseDate(
          a.created_at || a.timestamp || a.date
        );

        const dateB = parseDate(
          b.created_at || b.timestamp || b.date
        );

        // Newest first
        if (dateA && dateB) {
          return dateB.getTime() - dateA.getTime();
        }

        if (dateA) return -1;
        if (dateB) return 1;

        return 0;
      });
  }, [logs, search, filter]);

  // =====================================================
  // STATISTICS
  // =====================================================
  const successfulLogs = useMemo(
    () => logs.filter((log) => getStatus(log) === "success"),
    [logs]
  );

  const failedLogs = useMemo(
    () => logs.filter((log) => getStatus(log) === "failed"),
    [logs]
  );

  // =====================================================
  // PAGE
  // =====================================================
  return (
    <div className="logs-page">
      <div className="logs-grid"></div>

      <div className="logs-glow logs-glow-one"></div>
      <div className="logs-glow logs-glow-two"></div>

      {/* HEADER */}
      <header className="logs-header">
        <div>
          <div className="logs-badge">
            <span></span>
            SECURITY MONITOR
          </div>

          <h1>
            Activity <span>Logs</span>
          </h1>

          <p>
            Monitor and review your CipherCore security activity.
          </p>
        </div>

        <div className="logs-security">
          <FaShieldAlt />

          <div>
            <strong>Security Monitor</strong>
            <small>Real-time activity tracking</small>
          </div>
        </div>
      </header>

      {/* STATISTICS */}
      <section className="logs-stats">
        <div className="log-stat">
          <div className="log-stat-icon">
            <FaHistory />
          </div>

          <div>
            <span>Total Events</span>
            <strong>{logs.length}</strong>
          </div>
        </div>

        <div className="log-stat">
          <div className="log-stat-icon success-icon">
            <FaCheckCircle />
          </div>

          <div>
            <span>Successful</span>
            <strong>{successfulLogs.length}</strong>
          </div>
        </div>

        <div className="log-stat">
          <div className="log-stat-icon failed-icon">
            <FaTimesCircle />
          </div>

          <div>
            <span>Failed</span>
            <strong>{failedLogs.length}</strong>
          </div>
        </div>

        <div className="log-stat">
          <div className="log-stat-icon">
            <FaShieldAlt />
          </div>

          <div>
            <span>Security Status</span>
            <strong className="protected">Protected</strong>
          </div>
        </div>
      </section>

      {/* TOOLBAR */}
      <section className="logs-toolbar">
        <div className="logs-search">
          <FaSearch />

          <input
            type="text"
            placeholder="Search activity, IP or location..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <div className="logs-filters">
          {["All", "Success", "Failed"].map((item) => (
            <button
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <button
          className="refresh-logs"
          onClick={fetchLogs}
          disabled={loading}
        >
          <FaSyncAlt
            className={loading ? "refresh-spin" : ""}
          />

          Refresh
        </button>
      </section>

      {/* SECURITY ACTIVITY */}
      <section className="logs-card">
        <div className="logs-card-header">
          <div>
            <h2>Security Activity</h2>
            <p>Recent actions performed on your account</p>
          </div>

          <FaHistory />
        </div>

        {loading ? (
          <div className="logs-loading">
            <div className="loading-ring"></div>
            <p>Loading security activity...</p>
          </div>
        ) : error ? (
          <div className="logs-error">
            <FaTimesCircle />
            <p>{error}</p>

            <button onClick={fetchLogs}>
              Try Again
            </button>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="logs-empty">
            <FaHistory />

            <h3>No activity found</h3>

            <p>
              {search || filter !== "All"
                ? "No records match your current search or filter."
                : "Your security activity will appear here."}
            </p>
          </div>
        ) : (
          <div className="logs-list">
            {filteredLogs.map((log, index) => {
              const status = getStatus(log);

              const action =
                log.action ||
                log.activity ||
                log.event ||
                "Security Activity";

              const description =
                log.description ||
                log.message ||
                log.details ||
                "Activity recorded";

              return (
                <div
                  className="log-row"
                  key={log.id ?? `${action}-${index}`}
                >
                  {/* ACTION ICON */}
                  <div
                    className={`log-action-icon ${status}`}
                  >
                    {getIcon(action)}
                  </div>

                  {/* ACTION DETAILS */}
                  <div className="log-details">
                    <strong>{action}</strong>
                    <span>{description}</span>
                  </div>

                  {/* DEVICE */}
                  <div className="log-device">
                    <FaMobileAlt />

                    <div className="device-info">
                      <strong>
                        {log.device ||
                          log.device_name ||
                          log.browser ||
                          "Unknown Device"}
                      </strong>

                      <small>
                        {log.os ||
                          log.operating_system ||
                          "Unknown OS"}
                      </small>

                      {log.browser && (
                        <small className="device-browser">
                          {log.browser}
                        </small>
                      )}
                    </div>
                  </div>

                  {/* IP ADDRESS */}
                  <div className="log-ip">
                    <span>IP Address</span>

                    <strong>
                      {log.ip_address || log.ip || "—"}
                    </strong>
                  </div>

                  {/* LOCATION */}
                  <div className="log-location">
                    <span>
                      <FaMapMarkerAlt />
                      Location
                    </span>

                    <strong>
                      {getLocation(log.location)}
                    </strong>
                  </div>

                  {/* TIME */}
                  <div className="log-time">
                    {formatDate(
                      log.created_at ||
                        log.timestamp ||
                        log.date
                    )}
                  </div>

                  {/* STATUS */}
                  <div className={`log-status ${status}`}>
                    {status === "success" && (
                      <FaCheckCircle />
                    )}

                    {status === "failed" && (
                      <FaTimesCircle />
                    )}

                    {status === "info" && (
                      <FaShieldAlt />
                    )}

                    <span>
                      {status === "success"
                        ? "Success"
                        : status === "failed"
                        ? "Failed"
                        : "Info"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="logs-footer">
        <span>🔐 CipherCore Security Suite</span>
        <span>Activity monitoring enabled</span>
        <span>© 2026</span>
      </footer>
    </div>
  );
}