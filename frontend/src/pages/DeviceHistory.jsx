import { useCallback, useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import "../styles/device-history.css";

export default function DeviceHistory() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadDevices = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("access_token");

      if (!token) {
        setDevices([]);
        setError("Your session has expired. Please log in again.");
        return;
      }

      const response = await api.get("/devices/", {
        timeout: 15000,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = response.data;

      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.devices)
        ? data.devices
        : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.data?.devices)
        ? data.data.devices
        : Array.isArray(data?.history)
        ? data.history
        : Array.isArray(data?.device_history)
        ? data.device_history
        : null;

      if (!list) {
        console.error("Unexpected device API response:", data);

        setDevices([]);
        setError(
          "The backend response is invalid. Please check the device API."
        );
        return;
      }

      setDevices(list);
    } catch (err) {
      console.error("DEVICE HISTORY ERROR:", err);

      const status = err.response?.status;
      const serverMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.response?.data?.detail;

      if (status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (status === 403) {
        setError(
          "Access denied. You do not have permission to view device history."
        );
      } else if (status === 404) {
        setError(
          "Device API route not found. Check the Flask devices route and API URL."
        );
      } else if (status === 500) {
        setError(
          serverMessage ||
            "Flask encountered an internal error while loading device history."
        );
      } else if (err.code === "ECONNABORTED") {
        setError(
          "The server took too long to respond. Please check that Flask is running."
        );
      } else if (!err.response && err.request) {
        setError(
          "Cannot connect to Flask. Start your backend at http://localhost:5000 and check your API configuration."
        );
      } else {
        setError(
          serverMessage ||
            err.message ||
            "Unable to load device history."
        );
      }

      setDevices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDevices();
  }, [loadDevices, refreshKey]);

  const formatDate = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getDeviceName = (device) =>
    device?.device ||
    device?.device_name ||
    device?.device_type ||
    device?.name ||
    "Unknown Device";

  const getOperatingSystem = (device) =>
    device?.operating_system ||
    device?.os ||
    device?.platform ||
    "Unknown";

  const getLastActive = (device) =>
    device?.last_active ||
    device?.last_login ||
    device?.created_at ||
    device?.timestamp ||
    device?.last_seen;

  const getStatus = (device) =>
    device?.status ||
    (device?.is_active ? "Active" : "Recorded");

  const handleRefresh = () => {
    if (!loading) {
      setRefreshKey((value) => value + 1);
    }
  };

  return (
    <>
      <Sidebar />

      <main className="device-page">
        <div className="device-grid-bg" aria-hidden="true" />
        <div className="device-orb device-orb-one" aria-hidden="true" />
        <div className="device-orb device-orb-two" aria-hidden="true" />

        {/* HEADER */}
        <header className="device-header">
          <div className="device-heading">
            <div className="device-main-icon">🖥️</div>

            <div>
              <h1>Device History</h1>
              <p>
                Monitor devices that have accessed your CipherCore
                account.
              </p>
            </div>
          </div>

          <button
            type="button"
            className={`device-refresh ${
              loading ? "is-loading" : ""
            }`}
            onClick={handleRefresh}
            disabled={loading}
            aria-label="Refresh device history"
          >
            <span className="refresh-icon" aria-hidden="true">
              ↻
            </span>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {/* SECURITY STATUS */}
        <section className="device-status">
          <div className="status-icon">🛡️</div>

          <div className="status-copy">
            <strong>Account Security</strong>
            <p>
              Review devices connected to your CipherCore account.
            </p>
          </div>

          <span className="security-indicator">
            <span />
            Security Center
          </span>
        </section>

        {/* DEVICE CARD */}
        <section className="device-card">
          <div className="device-card-header">
            <div>
              <h2>Connected Devices</h2>
              <p>Devices detected from your account activity.</p>
            </div>

            <span className="device-count">
              {devices.length}{" "}
              {devices.length === 1 ? "Device" : "Devices"}
            </span>
          </div>

          {/* LOADING */}
          {loading && (
            <div
              className="device-empty device-loading-state"
              aria-live="polite"
            >
              <div className="loading-icon">
                <span />
              </div>

              <h3>Loading devices...</h3>
              <p>Securely checking your account activity.</p>

              <div className="loading-track">
                <span />
              </div>
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="device-error" role="alert">
              <span className="error-symbol">!</span>

              <div>
                <strong>Unable to load device history</strong>
                <p>{error}</p>

                <button
                  type="button"
                  className="device-retry"
                  onClick={handleRefresh}
                  disabled={loading}
                >
                  Try Again ↻
                </button>
              </div>
            </div>
          )}

          {/* EMPTY STATE */}
          {!loading && !error && devices.length === 0 && (
            <div className="device-empty">
              <div className="empty-icon">🖥️</div>

              <h3>No device history yet</h3>

              <p>
                No device records were returned for your account.
                Device history will appear here when the backend
                records it.
              </p>
            </div>
          )}

          {/* DEVICE LIST */}
          {!loading && !error && devices.length > 0 && (
            <div className="device-list">
              {devices.map((device, index) => {
                const status = getStatus(device);
                const active =
                  String(status).toLowerCase() === "active";

                return (
                  <article
                    className="device-item"
                    key={
                      device.id ??
                      device.device_id ??
                      `${getDeviceName(device)}-${index}`
                    }
                    style={{ "--item-index": index }}
                  >
                    <div className="device-icon">💻</div>

                    <div className="device-info">
                      <div className="device-name-row">
                        <h3>{getDeviceName(device)}</h3>

                        <span
                          className={
                            active
                              ? "device-active"
                              : "device-inactive"
                          }
                        >
                          {status}
                        </span>
                      </div>

                      <div className="device-details">
                        <div className="device-detail">
                          <span>🌐</span>
                          <strong>Browser</strong>
                          <small>
                            {device.browser || "Unknown"}
                          </small>
                        </div>

                        <div className="device-detail">
                          <span>💻</span>
                          <strong>Operating System</strong>
                          <small>
                            {getOperatingSystem(device)}
                          </small>
                        </div>

                        <div className="device-detail">
                          <span>🌍</span>
                          <strong>IP Address</strong>
                          <small>
                            {device.ip_address ||
                              device.ip ||
                              "Unknown"}
                          </small>
                        </div>

                        <div className="device-detail">
                          <span>📍</span>
                          <strong>Location</strong>
                          <small>
                            {device.location || "Unavailable"}
                          </small>
                        </div>

                        <div className="device-detail">
                          <span>🕐</span>
                          <strong>Last Active</strong>
                          <small>
                            {formatDate(getLastActive(device))}
                          </small>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="device-footer">
          <span>🔐 CipherCore Security Suite</span>
          <span>Secure · Private · Protected</span>
        </footer>
      </main>
    </>
  );
}