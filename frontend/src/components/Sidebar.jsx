
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  FaHome,
  FaLock,
  FaUnlock,
  FaFolderOpen,
  FaHistory,
  FaCog,
  FaSignOutAlt,
  FaShieldAlt,
  FaClock,
  FaDesktop,
  FaUsb
} from "react-icons/fa";

import api from "../services/api";
import "../styles/sidebar.css";

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  const [loggingOut, setLoggingOut] = useState(false);

  const menu = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: <FaHome />
    },
    {
      name: "Encrypt",
      path: "/encrypt",
      icon: <FaLock />
    },
    {
      name: "Decrypt",
      path: "/decrypt",
      icon: <FaUnlock />
    },
    {
      name: "Vault",
      path: "/vault",
      icon: <FaFolderOpen />
    },
    {
      name: "Login History",
      path: "/login-history",
      icon: <FaClock />
    },
    {
      name: "Device History",
      path: "/devices",
      icon: <FaDesktop />
    },
    {
      name: "USB Security",
      path: "/usb",
      icon: <FaUsb />
    },
    {
      name: "Logs",
      path: "/logs",
      icon: <FaHistory />
    },
    {
      name: "Settings",
      path: "/settings",
      icon: <FaCog />
    }
  ];

  // Logout and record the session in Flask
  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("jwt_token");

    try {
      if (!token) {
        throw new Error("Authentication token not found.");
      }

      // Call backend BEFORE deleting JWT token
      const response = await api.post(
        "/auth/logout",
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      console.log("Logout recorded:", response.data);

      // Clear local session after successful logout
      localStorage.removeItem("token");
      localStorage.removeItem("access_token");
      localStorage.removeItem("jwt_token");
      localStorage.removeItem("jwt");
      localStorage.removeItem("user");

      navigate("/login", { replace: true });

    } catch (error) {
      console.error(
        "Logout API error:",
        error.response?.data || error.message
      );

      alert(
        "Logout could not be recorded. Please check your connection and try again."
      );

      setLoggingOut(false);
    }
  };

  return (
    <aside className="sidebar">

      {/* Animated background glows */}
      <div className="sidebar-glow glow-one"></div>
      <div className="sidebar-glow glow-two"></div>

      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          <FaShieldAlt />
        </div>

        <div className="logo-content">
          <span className="logo-title">CipherCore</span>
          <span className="logo-subtitle">
            SECURITY SUITE
          </span>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="sidebar-menu">
        <div className="menu-label">MAIN MENU</div>

        {menu.map((item, index) => {
          const active = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={
                active
                  ? "sidebar-link active"
                  : "sidebar-link"
              }
              style={{
                animationDelay: `${index * 0.05}s`
              }}
            >
              {active && (
                <span className="active-line"></span>
              )}

              <span className="sidebar-icon">
                {item.icon}
              </span>

              <span className="sidebar-text">
                {item.name}
              </span>

              {active && (
                <span className="active-dot"></span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Security Status Card */}
      <div className="sidebar-security">
        <div className="security-icon">
          <FaShieldAlt />
        </div>

        <div className="security-info">
          <span>SYSTEM STATUS</span>
          <strong>Protected</strong>
        </div>

        <div className="status-dot"></div>
      </div>

      {/* Logout Button */}
      <button
        className="sidebar-logout"
        onClick={handleLogout}
        disabled={loggingOut}
      >
        <span className="logout-icon">
          <FaSignOutAlt />
        </span>

        <span>
          {loggingOut ? "Logging out..." : "Logout"}
        </span>
      </button>

    </aside>
  );
}
