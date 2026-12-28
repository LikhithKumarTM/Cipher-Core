
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import { AnimatePresence } from "framer-motion";
import PageTransition from "./components/PageTransition";

// =========================================================
// PAGES
// =========================================================

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Encrypt from "./pages/Encrypt";
import Decrypt from "./pages/Decrypt";
import Vault from "./pages/Vault";
import VerifyOTP from "./pages/VerifyOTP";
import Settings from "./pages/Settings";
import ForgotPassword from "./pages/ForgotPassword";

import LoginHistory from "./pages/LoginHistory";
import DeviceHistory from "./pages/DeviceHistory";
import USBSecurity from "./pages/USBSecurity";
import Logs from "./pages/Logs";

import FaceTest from "./FaceTest";

// =========================================================
// AUTH TOKEN
// =========================================================

function getAuthToken() {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("jwt_token")
  );
}

// =========================================================
// PROTECTED ROUTE
// =========================================================

function ProtectedRoute({ children }) {
  const token = getAuthToken();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// =========================================================
// ANIMATED ROUTES
// =========================================================

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes
        location={location}
        key={location.pathname}
      >
        <Route
          path="/"
          element={
            <PageTransition>
              <Landing />
            </PageTransition>
          }
        />

        <Route
          path="/login"
          element={
            <PageTransition>
              <Login />
            </PageTransition>
          }
        />

        <Route
          path="/register"
          element={
            <PageTransition>
              <Register />
            </PageTransition>
          }
        />

        <Route
          path="/verify-otp"
          element={
            <PageTransition>
              <VerifyOTP />
            </PageTransition>
          }
        />

        <Route
          path="/forgot-password"
          element={
            <PageTransition>
              <ForgotPassword />
            </PageTransition>
          }
        />

        <Route
          path="/face-test"
          element={
            <PageTransition>
              <FaceTest />
            </PageTransition>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Dashboard />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/encrypt"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Encrypt />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/decrypt"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Decrypt />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/vault"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Vault />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/logs"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Logs />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Settings />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Settings />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Settings />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/login-history"
          element={
            <ProtectedRoute>
              <PageTransition>
                <LoginHistory />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/devices"
          element={
            <ProtectedRoute>
              <PageTransition>
                <DeviceHistory />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/usb"
          element={
            <ProtectedRoute>
              <PageTransition>
                <USBSecurity />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </AnimatePresence>
  );
}

// =========================================================
// APP
// =========================================================

function App() {
  return (
    <BrowserRouter>
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

export default App;
