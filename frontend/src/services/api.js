
import axios from "axios";

const api = axios.create({
  baseURL: "https://cipher-core-1.onrender.com/api",
  timeout: 65000,
  headers: {
    Accept: "application/json",
  },
});

// Get stored JWT.
const getValidToken = () => {
  const token =
    localStorage.getItem("token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("jwt_token") ||
    localStorage.getItem("jwt");

  if (!token) return null;

  try {
    const parts = token.split(".");

    if (parts.length !== 3) {
      throw new Error("Invalid JWT format");
    }

    const payloadPart = parts[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const paddedPayload =
      payloadPart +
      "=".repeat((4 - (payloadPart.length % 4)) % 4);

    const payload = JSON.parse(
      decodeURIComponent(
        Array.from(atob(paddedPayload), (char) =>
          "%" + char.charCodeAt(0).toString(16).padStart(2, "0")
        ).join("")
      )
    );

    const now = Math.floor(Date.now() / 1000);

    if (payload.exp && payload.exp <= now) {
      clearAuthTokens();
      return null;
    }

    localStorage.setItem("token", token);
    localStorage.setItem("access_token", token);

    return token;
  } catch (error) {
    console.warn("Invalid authentication token:", error.message);
    clearAuthTokens();
    return null;
  }
};

// Clear authentication tokens.
export const clearAuthTokens = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("access_token");
  localStorage.removeItem("jwt_token");
  localStorage.removeItem("jwt");
  localStorage.removeItem("user");
};

// Attach JWT to requests.
api.interceptors.request.use(
  (config) => {
    const token = getValidToken();

    config.headers = config.headers || {};

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }

    if (
      typeof FormData !== "undefined" &&
      config.data instanceof FormData
    ) {
      delete config.headers["Content-Type"];
    } else if (config.data !== undefined) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle authentication errors.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const data = error.response?.data;

    const message = String(
      data?.message || data?.error || ""
    ).toLowerCase();

    const isOtpRequest =
      url.includes("/otp/") ||
      url.includes("/encrypt/verify-otp") ||
      url.includes("/decrypt/verify-otp");

    const isLogoutRequest = url.includes("/auth/logout");

    if (
      status === 401 &&
      !isOtpRequest &&
      !isLogoutRequest &&
      (
        message.includes("expired") ||
        message.includes("login required") ||
        message.includes("invalid login session")
      )
    ) {
      clearAuthTokens();

      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export default api;
