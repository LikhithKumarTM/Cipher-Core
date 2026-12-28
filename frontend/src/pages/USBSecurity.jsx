
import { useCallback, useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import "../styles/usb-security.css";

export default function USBSecurity() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadUSBDevices = useCallback(async () => {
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

      // api.js should use baseURL: "http://localhost:5000/api"
      const response = await api.get("/usb/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = response.data;

      // Accept common response structures.
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.devices)
        ? data.devices
        : Array.isArray(data?.data?.devices)
        ? data.data.devices
        : Array.isArray(data?.history)
        ? data.history
        : null;

      if (!list) {
        console.error("Unexpected USB API response:", data);
        setDevices([]);
        setError(
          "The USB API returned an unexpected response. Check the Flask endpoint."
        );
        return;
      }

      setDevices(list);
    } catch (err) {
      console.error("USB SECURITY ERROR:", err);

      const status = err.response?.status;
      const serverMessage =
        err.response?.data?.message ||
        err.response?.data?.error;

      if (status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (status === 403) {
        setError("You do not have permission to access USB history.");
      } else if (status === 404) {
        setError(
          "USB API not found. Check the Flask route and API URL."
        );
      } else if (status === 500) {
        setError(
          serverMessage ||
            "The Flask backend encountered an error. Check its terminal."
        );
      } else if (!err.response && err.request) {
        setError(
          "Cannot connect to Flask. Check that the backend is running on port 5000."
        );
      } else {
        setError(
          serverMessage ||
            err.message ||
            "Unable to load USB device history."
        );
      }

      setDevices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUSBDevices();
  }, [loadUSBDevices, refreshKey]);

  const handleRefresh = () => {
    if (!loading) {
      setRefreshKey((value) => value + 1);
    }
  };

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

  return (
    <>
      <Sidebar />

      <main className="usb-page">
        {/* HEADER */}
        <div className="usb-header">
          <div className="usb-heading">
            <div className="usb-main-icon">🔌</div>

            <div>
              <h1>USB Security</h1>
              <p>
                Monitor USB devices connected to your CipherCore system.
              </p>
            </div>
          </div>

          <button
            type="button"
            className={`usb-refresh ${loading ? "is-loading" : ""}`}
            onClick={handleRefresh}
            disabled={loading}
          >
            ↻ {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* SECURITY STATUS */}
        <div className="usb-status">
          <div className="usb-status-icon">🛡️</div>

          <div>
            <strong>USB Protection</strong>
            <p>
              Monitor removable storage devices used with CipherCore.
            </p>
          </div>

          <span className="usb-protected">● Protected</span>
        </div>

        {/* USB HISTORY CARD */}
        <section className="usb-card">
          <div className="usb-card-header">
            <div>
              <h2>USB Device History</h2>
              <p>Previously detected USB devices</p>
            </div>

            <span className="usb-count">
              {devices.length}{" "}
              {devices.length === 1 ? "Device" : "Devices"}
            </span>
          </div>

          {/* LOADING */}
          {loading && (
            <div className="usb-empty" aria-live="polite">
              <div className="usb-empty-icon">⏳</div>
              <h3>Checking USB devices...</h3>
              <p>Loading USB security information.</p>
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="usb-error" role="alert">
              <p>❌ {error}</p>

              <button
                type="button"
                className="usb-refresh"
                onClick={handleRefresh}
              >
                Try Again ↻
              </button>
            </div>
          )}

          {/* EMPTY STATE */}
          {!loading && !error && devices.length === 0 && (
            <div className="usb-empty">
              <div className="usb-empty-icon">🔌</div>
              <h3>No USB devices detected</h3>
              <p>
                No USB device records were returned by the backend.
                Connect a USB drive and refresh if detection is enabled.
              </p>
            </div>
          )}

          {/* DEVICE LIST */}
          {!loading && !error && devices.length > 0 && (
            <div className="usb-list">
              {devices.map((device, index) => {
                const status = device.status || "Unknown";
                const connected =
                  String(status).toLowerCase() === "connected";

                return (
                  <article
                    className="usb-item"
                    key={device.id ?? device.device_id ?? index}
                  >
                    <div className="usb-icon">🔌</div>

                    <div className="usb-info">
                      <div className="usb-name-row">
                        <h3>
                          {device.device_name ||
                            device.device ||
                            "Unknown USB Device"}
                        </h3>

                        <span
                          className={
                            connected
                              ? "usb-connected"
                              : "usb-disconnected"
                          }
                        >
                          ● {status}
                        </span>
                      </div>

                      <div className="usb-details">
                        <div>
                          <span>💾</span>
                          <strong>Device Type</strong>
                          <small>
                            {device.device_type || "USB Storage"}
                          </small>
                        </div>

                        <div>
                          <span>🏷️</span>
                          <strong>Manufacturer</strong>
                          <small>
                            {device.manufacturer || "Unknown"}
                          </small>
                        </div>

                        <div>
                          <span>💿</span>
                          <strong>Storage</strong>
                          <small>{device.storage || "Unknown"}</small>
                        </div>

                        <div>
                          <span>🖥️</span>
                          <strong>Computer</strong>
                          <small>
                            {device.computer || "This device"}
                          </small>
                        </div>

                        <div>
                          <span>🕐</span>
                          <strong>Last Detected</strong>
                          <small>
                            {formatDate(
                              device.last_detected ||
                                device.detected_at ||
                                device.created_at
                            )}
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
      </main>
    </>
  );
}
