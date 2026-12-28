
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  FaUnlock,
  FaUpload,
  FaFile,
  FaShieldAlt,
  FaKey,
  FaCheckCircle,
  FaTimes,
  FaFingerprint,
  FaDownload,
  FaEye,
  FaEyeSlash,
  FaFolder,
} from "react-icons/fa";
import api from "../services/api";
import "../styles/decrypt.css";

const OTP_LENGTH = 6;

export default function Decrypt() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const fileInputRef = useRef(null);
  const otpRefs = useRef([]);
  const vaultRequestRef = useRef(0);
  const downloadUrlRef = useRef(null);

  const [file, setFile] = useState(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [passwordVerified, setPasswordVerified] = useState(false);
  const [verifyingPassword, setVerifyingPassword] = useState(false);

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  const [decrypting, setDecrypting] = useState(false);
  const [previewSession, setPreviewSession] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewName, setPreviewName] = useState("");
  const [previewExpiry, setPreviewExpiry] = useState(null);
  const previewTimerRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getToken = useCallback(() => {
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("access_token")
    );
  }, []);

  const getUserEmail = useCallback(() => {
    const savedEmail = localStorage.getItem("user_email");

    if (savedEmail) {
      return savedEmail.trim().toLowerCase();
    }

    try {
      const savedUser = localStorage.getItem("user");
      const user = savedUser ? JSON.parse(savedUser) : null;

      return user?.email?.trim().toLowerCase() || "";
    } catch {
      return "";
    }
  }, []);

  const getErrorMessage = async (err) => {
    const data = err?.response?.data;

    if (data instanceof Blob) {
      try {
        const text = await data.text();
        const result = JSON.parse(text);

        return (
          result.message ||
          result.error ||
          "The request failed."
        );
      } catch {
        return "The server returned an invalid error response.";
      }
    }

    if (typeof data === "string") {
      return data || err.message || "Something went wrong.";
    }

    return (
      data?.message ||
      data?.error ||
      err?.message ||
      "Something went wrong."
    );
  };

  const resetOtp = useCallback(() => {
    setOtp("");
    setOtpSent(false);
    setOtpVerified(false);
    otpRefs.current = [];
  }, []);

  const resetVerification = useCallback(() => {
    setPasswordVerified(false);
    resetOtp();
  }, [resetOtp]);

  const clearNotices = () => {
    setError("");
    setMessage("");
  };

  // Release any temporary download URL when the component unmounts.
  useEffect(() => {
    return () => {
      vaultRequestRef.current += 1;

      if (downloadUrlRef.current) {
        URL.revokeObjectURL(downloadUrlRef.current);
        downloadUrlRef.current = null;
      }
      if (previewTimerRef.current) window.clearInterval(previewTimerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // FILE SELECTION
  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    // If the file picker was cancelled, keep the current selection.
    if (!selectedFile) return;

    clearNotices();
    setProgress(0);
    setPassword("");
    resetVerification();

    if (!selectedFile.name.toLowerCase().endsWith(".cipher")) {
      setFile(null);
      event.target.value = "";
      setError("Please select a valid .cipher encrypted file.");
      return;
    }

    setFile(selectedFile);
    setMessage(`"${selectedFile.name}" selected successfully.`);
  };

  const removeFile = () => {
    if (decrypting || verifyingPassword || sendingOtp || verifyingOtp) {
      return;
    }

    vaultRequestRef.current += 1;

    setFile(null);
    setPassword("");
    setShowPassword(false);
    resetVerification();
    setProgress(0);
    clearNotices();

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // LOAD FILE SELECTED FROM VAULT
  useEffect(() => {
    const fileId = searchParams.get("fileId");
    const filename = searchParams.get("filename");

    if (!fileId) return undefined;

    const requestId = ++vaultRequestRef.current;
    let cancelled = false;

    const loadVaultFile = async () => {
      clearNotices();

      try {
        const token = getToken();

        if (!token) {
          throw new Error("Please log in again.");
        }

        // The Vault's display/original filename may not include .cipher.
        // fileId is the authoritative selection; the name is normalized by Vault.
        if (!filename) {
          throw new Error("Invalid file selected from the vault.");
        }

        const response = await api.get(
          `/vault/download/${encodeURIComponent(fileId)}`,
          {
            responseType: "blob",
            timeout: 120000,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (
          cancelled ||
          requestId !== vaultRequestRef.current
        ) {
          return;
        }

        const downloadedFile = response.data;

        if (!(downloadedFile instanceof Blob) || downloadedFile.size === 0) {
          throw new Error("The encrypted file is empty or unavailable.");
        }

        const selectedFile = new File(
          [downloadedFile],
          filename,
          {
            type:
              downloadedFile.type ||
              "application/octet-stream",
          }
        );

        setFile(selectedFile);
        setPassword("");
        resetVerification();
        setProgress(0);
        setError("");
        setMessage(`"${filename}" selected from your vault.`);

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      } catch (err) {
        if (
          !cancelled &&
          requestId === vaultRequestRef.current
        ) {
          setError(await getErrorMessage(err));
        }
      }
    };

    loadVaultFile();

    return () => {
      cancelled = true;
    };
  }, [searchParams, getToken, resetVerification]);

  // VERIFY PASSWORD
  const verifyPassword = async () => {
    clearNotices();

    if (!file) {
      setError("Please select an encrypted file first.");
      return;
    }

    if (!password.trim()) {
      setError("Please enter your decryption password.");
      return;
    }

    const token = getToken();

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    setPasswordVerified(false);
    resetOtp();
    setVerifyingPassword(true);

    try {
      const formData = new FormData();

      formData.append("file", file);
      formData.append("password", password);

      const response = await api.post(
        "/decrypt/verify-password",
        formData,
        {
          timeout: 120000,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data?.verified === true) {
        setPasswordVerified(true);
        setMessage("Password verified successfully.");
      } else {
        setError(
          response.data?.message ||
          "Incorrect password. Please try again."
        );
      }
    } catch (err) {
      setError(await getErrorMessage(err));
    } finally {
      setVerifyingPassword(false);
    }
  };

  // SEND EMAIL OTP
  const sendOTP = async () => {
    clearNotices();

    if (!file || !passwordVerified) {
      setError("Please select a file and verify your password first.");
      return;
    }

    const token = getToken();
    const email = getUserEmail();

    if (!token || !email) {
      setError("Your login session or registered email is missing.");
      return;
    }

    setSendingOtp(true);

    try {
      const response = await api.post(
        "/otp/send",
        { email },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // A previous OTP must not remain usable in this UI.
      setOtp("");
      setOtpVerified(false);
      setOtpSent(true);

      setMessage(
        response.data?.message ||
        "OTP sent to your registered email."
      );

      requestAnimationFrame(() => {
        otpRefs.current[0]?.focus();
      });
    } catch (err) {
      setError(await getErrorMessage(err));
    } finally {
      setSendingOtp(false);
    }
  };

  // OTP INPUT
  const handleOtpChange = (index, value) => {
    const digits = value.replace(/\D/g, "");

    clearNotices();
    setOtpVerified(false);

    if (!digits) {
      const current = otp.split("");
      current[index] = "";
      setOtp(current.join("").slice(0, OTP_LENGTH));
      return;
    }

    // Support pasting multiple digits into a single OTP field.
    if (digits.length > 1) {
      const pasted = digits.slice(0, OTP_LENGTH);

      setOtp(pasted);

      const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);

      requestAnimationFrame(() => {
        otpRefs.current[focusIndex]?.focus();
      });

      return;
    }

    const current = otp.split("");
    current[index] = digits[0];

    const nextOtp = current.join("").slice(0, OTP_LENGTH);
    setOtp(nextOtp);

    if (index < OTP_LENGTH - 1) {
      requestAnimationFrame(() => {
        otpRefs.current[index + 1]?.focus();
      });
    }
  };

  const handleOtpKeyDown = (event, index) => {
    if (event.key === "Backspace") {
      event.preventDefault();

      const current = otp.split("");

      if (current[index]) {
        current[index] = "";
        setOtp(current.join(""));
        setOtpVerified(false);
        clearNotices();
      } else if (index > 0) {
        current[index - 1] = "";
        setOtp(current.join(""));
        setOtpVerified(false);

        requestAnimationFrame(() => {
          otpRefs.current[index - 1]?.focus();
        });
      }

      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      otpRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (event) => {
    event.preventDefault();

    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (!pasted) return;

    setOtp(pasted);
    setOtpVerified(false);
    clearNotices();

    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);

    requestAnimationFrame(() => {
      otpRefs.current[focusIndex]?.focus();
    });
  };

  // VERIFY OTP
  const verifyOTP = async () => {
    clearNotices();

    if (!file || !passwordVerified) {
      setError("Please select a file and verify your password first.");
      return;
    }

    if (!otpSent || !new RegExp(`^\\d{${OTP_LENGTH}}$`).test(otp)) {
      setError("Please enter the complete six-digit OTP.");
      return;
    }

    const token = getToken();
    const email = getUserEmail();

    if (!token || !email) {
      setError("Your login session or registered email is missing.");
      return;
    }

    setVerifyingOtp(true);
    setOtpVerified(false);

    try {
      const response = await api.post(
        "/otp/check",
        { email, otp },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data?.verified === true) {
        setOtpVerified(true);
        setMessage("Password and email OTP verified successfully.");
      } else {
        setError(
          response.data?.message ||
          "OTP verification failed. Please try again."
        );
      }
    } catch (err) {
      setError(await getErrorMessage(err));
    } finally {
      setVerifyingOtp(false);
    }
  };

  // DOWNLOAD FILENAME
  const getDownloadFilename = (headers, fallback) => {
    const disposition = headers?.["content-disposition"];

    if (disposition) {
      // Supports RFC 5987 filenames as well as ordinary filenames.
      const encodedMatch = disposition.match(
        /filename\*=UTF-8''([^;]+)/i
      );

      if (encodedMatch?.[1]) {
        try {
          return decodeURIComponent(
            encodedMatch[1].trim().replace(/^"|"$/g, "")
          );
        } catch {
          // Fall back to filename= or the original filename.
        }
      }

      const regularMatch = disposition.match(
        /filename="?([^";]+)"?/i
      );

      if (regularMatch?.[1]) {
        return regularMatch[1].trim();
      }
    }

    return fallback.toLowerCase().endsWith(".cipher")
      ? fallback.slice(0, -7)
      : fallback;
  };

  // DECRYPT AND DOWNLOAD
  const handleDecrypt = async (event) => {
    event.preventDefault();
    clearNotices();

    if (!file) {
      setError("Please select an encrypted file.");
      return;
    }

    if (!passwordVerified) {
      setError("Please verify your password first.");
      return;
    }

    if (!otpVerified || !new RegExp(`^\\d{${OTP_LENGTH}}$`).test(otp)) {
      setError("Please verify your email OTP first.");
      return;
    }

    const token = getToken();

    if (!token) {
      setError("Please log in again.");
      return;
    }

    setDecrypting(true);
    setProgress(5);

    let timer = null;

    try {
      timer = setInterval(() => {
        setProgress((previous) =>
          previous >= 90 ? previous : Math.min(previous + 5, 90)
        );
      }, 200);

      const formData = new FormData();

      formData.append("file", file);
      formData.append("password", password);
      formData.append("otp", otp);

      const response = await api.post(
        "/decrypt/decrypt",
        formData,
        {
          responseType: "blob",
          timeout: 120000,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.data || response.data.size === 0) {
        throw new Error("The decrypted file is empty.");
      }

      const contentType = String(
        response.headers?.["content-type"] || ""
      ).toLowerCase();

      if (
        contentType.includes("application/json") ||
        contentType.includes("text/json")
      ) {
        throw new Error(await getErrorMessage({
          response: { data: response.data },
        }));
      }

      const originalName = getDownloadFilename(
        response.headers,
        file.name
      );

      const downloadUrl = URL.createObjectURL(response.data);
      downloadUrlRef.current = downloadUrl;

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = originalName || "decrypted-file";

      document.body.appendChild(link);
      link.click();
      link.remove();

      // Revoke the temporary URL after the browser starts downloading.
      window.setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);

        if (downloadUrlRef.current === downloadUrl) {
          downloadUrlRef.current = null;
        }
      }, 1500);

      setProgress(100);
      setMessage(`File decrypted successfully: ${originalName}`);

      setPassword("");
      setPasswordVerified(false);
      resetOtp();
    } catch (err) {
      console.error("Decrypt request failed:", err);

      setProgress(0);
      setOtpVerified(false);
      setError(await getErrorMessage(err));
    } finally {
      if (timer) {
        clearInterval(timer);
      }

      setDecrypting(false);
    }
  };

  // TEMPORARY DECRYPTED PREVIEW (server session expires after 10 minutes)
  const closePreview = async () => {
    const token = getToken();
    const sessionId = previewSession;
    if (previewTimerRef.current) window.clearInterval(previewTimerRef.current);
    previewTimerRef.current = null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null); setPreviewSession(null); setPreviewName(""); setPreviewExpiry(null);
    if (sessionId && token) {
      try { await api.post(`/decrypt/preview-close/${encodeURIComponent(sessionId)}`, {}, { headers: { Authorization: `Bearer ${token}` } }); }
      catch (e) { console.warn("Preview cleanup request failed", e); }
    }
  };

  const startPreview = async () => {
    clearNotices();
    if (!file || !passwordVerified || !otpVerified || otp.length !== OTP_LENGTH) {
      setError("Verify your password and OTP before opening Preview."); return;
    }
    const token = getToken();
    if (!token) { setError("Please log in again."); return; }
    try {
      const fd = new FormData(); fd.append("file", file); fd.append("password", password); fd.append("otp", otp);
      const response = await api.post("/decrypt/preview-start", fd, { timeout: 120000, headers: { Authorization: `Bearer ${token}` } });
      const sessionId = response.data?.session_id;
      if (!sessionId) throw new Error("Preview session was not created.");
      const content = await api.get(`/decrypt/preview-content/${encodeURIComponent(sessionId)}`, { responseType: "blob", timeout: 120000, headers: { Authorization: `Bearer ${token}` } });
      const blob = content.data;
      if (!(blob instanceof Blob) || !blob.size) throw new Error("Preview content is unavailable.");
      const url = URL.createObjectURL(blob);
      setPreviewSession(sessionId); setPreviewUrl(url); setPreviewName(response.data.filename || file.name.replace(/\.cipher$/i, ""));
      const expiry = Date.now() + 600000; setPreviewExpiry(expiry);
      previewTimerRef.current = window.setInterval(() => {
        if (Date.now() >= expiry) {
          window.clearInterval(previewTimerRef.current); previewTimerRef.current = null;
          if (url) URL.revokeObjectURL(url);
          setPreviewUrl(null); setPreviewSession(null); setPreviewName(""); setPreviewExpiry(null);
          api.post(`/decrypt/preview-close/${encodeURIComponent(sessionId)}`, {}, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
          setMessage("Preview session expired and was closed.");
        }
      }, 1000);
      setMessage("Temporary preview opened. It expires within 10 minutes.");
    } catch (err) { setError(await getErrorMessage(err)); }
  };

  const formatSize = (bytes) => {
    if (!bytes) return "0 KB";

    return bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
      : `${(bytes / 1024).toFixed(2)} KB`;
  };

  const busy =
    decrypting ||
    verifyingPassword ||
    sendingOtp ||
    verifyingOtp;

  return (
    <div className="decrypt-page">
      <div className="decrypt-grid" />
      <div className="decrypt-glow decrypt-glow-left" />
      <div className="decrypt-glow decrypt-glow-right" />

      <div className="decrypt-particles">
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} />
        ))}
      </div>

      <header className="decrypt-header">
        <div>
          <div className="decrypt-badge">
            <span />
            SECURE DECRYPTION
          </div>

          <h1>
            Unlock your <span>files.</span>
          </h1>

          <p>
            Safely restore your encrypted files using your security
            credentials.
          </p>
        </div>

        <div className="decrypt-status">
          <FaShieldAlt />
          <div>
            <strong>Protected</strong>
            <small>Decryption Engine</small>
          </div>
        </div>
      </header>

      <main className="decrypt-content">
        <section className="decrypt-main-card">
          <div className="decrypt-title">
            <div className="decrypt-title-icon">
              <FaUnlock />
            </div>

            <div>
              <h2>File Decryption</h2>
              <p>Restore your protected file.</p>
            </div>
          </div>

          {/* SELECT FILE */}
          <section className="decrypt-file-section">
            <div className="decrypt-step-heading">
              <div>
                <h3>Select File</h3>
                <p>
                  Choose the encrypted file from your vault or browse
                  from your device.
                </p>
              </div>
            </div>

            <div className="decrypt-file-picker">
              <div className="decrypt-file-actions">
                <button
                  type="button"
                  className="decrypt-vault-button"
                  onClick={() => navigate("/vault?selectFor=decrypt")}
                  disabled={busy}
                >
                  <FaFolder />
                  From Vault
                </button>


                <input
                  ref={fileInputRef}
                  id="decrypt-file"
                  className="decrypt-hidden-file-input"
                  type="file"
                  accept=".cipher"
                  onChange={handleFileChange}
                  disabled={busy}
                />
              </div>

              {file ? (
                <div className="decrypt-selected-file">
                  <div className="decrypt-file-icon">
                    <FaFile />
                  </div>

                  <div className="decrypt-file-info">
                    <strong title={file.name}>{file.name}</strong>
                    <span>{formatSize(file.size)}</span>
                  </div>

                  <button
                    type="button"
                    className="decrypt-remove-file"
                    onClick={removeFile}
                    disabled={busy}
                    aria-label="Remove file"
                    title="Remove file"
                  >
                    <FaTimes />
                  </button>
                </div>
              ) : (
                <p className="decrypt-file-hint">
                  <FaShieldAlt />
                  Select a .cipher file to continue securely.
                </p>
              )}
            </div>
          </section>

          <div className="decrypt-form">
            <div className="decrypt-form-heading">
              <FaShieldAlt />
              <span>Decryption Security</span>
            </div>

            {/* PASSWORD */}
            <div className="decrypt-field">
              <label htmlFor="decrypt-password">
                Decryption Password
              </label>

              <div
                className="decrypt-input"
                style={{ position: "relative" }}
              >
                <FaKey />

                <input
                  id="decrypt-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your encryption password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    resetVerification();
                    clearNotices();
                  }}
                  disabled={busy}
                  autoComplete="current-password"
                  style={{ paddingRight: "50px" }}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  disabled={busy}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  title={
                    showPassword ? "Hide password" : "Show password"
                  }
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: "#9aa9bd",
                    cursor: "pointer",
                    padding: "6px",
                    fontSize: "17px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 10,
                  }}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              <div className="password-verify-row">
                <button
                  type="button"
                  className={[
                    "password-verify-button",
                    password.trim() ? "password-entered" : "",
                    passwordVerified ? "is-verified" : "",
                  ].filter(Boolean).join(" ")}
                  onClick={verifyPassword}
                  disabled={
                    !file ||
                    !password.trim() ||
                    busy ||
                    passwordVerified
                  }
                >
                  {verifyingPassword
                    ? "Verifying..."
                    : passwordVerified
                      ? "✓ Password Verified"
                      : "Verify Password"}
                </button>
              </div>
            </div>

            {/* EMAIL OTP */}
            <div className="decrypt-field otp-verification">
              <label>Email Verification OTP</label>

              <div
                className="otp-boxes"
                role="group"
                aria-label="Enter six-digit OTP"
              >
                {Array.from({ length: OTP_LENGTH }, (_, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      otpRefs.current[index] = element;
                    }}
                    className={`otp-box ${otp[index] ? "otp-filled" : ""}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete={
                      index === 0 ? "one-time-code" : "off"
                    }
                    maxLength={OTP_LENGTH}
                    aria-label={`OTP digit ${index + 1}`}
                    value={otp[index] || ""}
                    disabled={
                      !otpSent ||
                      busy ||
                      otpVerified
                    }
                    onChange={(event) =>
                      handleOtpChange(index, event.target.value)
                    }
                    onKeyDown={(event) =>
                      handleOtpKeyDown(event, index)
                    }
                    onPaste={handleOtpPaste}
                  />
                ))}
              </div>

              <p className="otp-hint">
                <span className="otp-pulse-dot" />
                Enter the six-digit code sent to your registered email
              </p>

              <div className="otp-button-row">
                <button
                  type="button"
                  className="decrypt-send-otp"
                  onClick={sendOTP}
                  disabled={
                    !passwordVerified ||
                    sendingOtp ||
                    busy
                  }
                >
                  {sendingOtp
                    ? "Sending..."
                    : otpSent
                      ? "✓ OTP Sent"
                      : "✉ Send OTP"}
                </button>

                <button
                  type="button"
                  className="otp-verify-button"
                  onClick={verifyOTP}
                  disabled={
                    !passwordVerified ||
                    !otpSent ||
                    otp.length !== OTP_LENGTH ||
                    otpVerified ||
                    verifyingOtp ||
                    busy
                  }
                >
                  {verifyingOtp
                    ? "Verifying..."
                    : otpVerified
                      ? "✓ Verified"
                      : "Verify OTP"}
                </button>
              </div>

              {otpVerified && (
                <p className="otp-verified-note">
                  <FaCheckCircle />
                  Email OTP verified successfully
                </p>
              )}
            </div>

            {/* PREVIEW: only shown after both verifications */}
            {passwordVerified && otpVerified && (
              <button type="button" className="decrypt-button" onClick={startPreview} disabled={busy || !!previewSession} style={{ marginTop: "12px" }}>
                <FaEye /> Preview Decrypted File (Temporary)
              </button>
            )}

            {/* ERROR */}
            {error && (
              <div
                className="decrypt-alert decrypt-error"
                role="alert"
              >
                <FaTimes />
                <span>{error}</span>
              </div>
            )}

            {/* SUCCESS */}
            {message && (
              <div
                className="decrypt-alert decrypt-success"
                role="status"
              >
                <FaCheckCircle />
                <span>{message}</span>
              </div>
            )}

            {/* PROGRESS */}
            {decrypting && (
              <div className="decrypt-progress">
                <div className="decrypt-progress-header">
                  <span>Decrypting file...</span>
                  <strong>{progress}%</strong>
                </div>

                <div className="decrypt-progress-track">
                  <div
                    className="decrypt-progress-bar"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <small>Secure decryption engine active</small>
              </div>
            )}

            {/* DECRYPT */}
            <button
              type="button"
              className="decrypt-button"
              onClick={handleDecrypt}
              disabled={
                busy ||
                !file ||
                !passwordVerified ||
                !otpVerified ||
                otp.length !== OTP_LENGTH
              }
            >
              {decrypting ? (
                <>
                  <span className="decrypt-spinner" />
                  Decrypting...
                </>
              ) : (
                <>
                  <FaUnlock />
                  Decrypt File
                  <FaDownload />
                </>
              )}
            </button>
          </div>
        </section>

        {/* SECURITY INFORMATION */}
        <aside className="decrypt-side">
          <div className="decrypt-visual">
            <div className="decrypt-orbit decrypt-orbit-one" />
            <div className="decrypt-orbit decrypt-orbit-two" />

            <div className="decrypt-core">
              <FaUnlock />
              <span>AES</span>
              <small>SECURE</small>
            </div>
          </div>

          <h2>
            Unlock securely.
            <br />
            <span>Keep control.</span>
          </h2>

          <p>
            Restore your encrypted file using the correct password and
            registered-email verification.
          </p>

          <div className="decrypt-features">
            <DecryptFeature
              icon={<FaShieldAlt />}
              title="Secure Processing"
              text="Encrypted files are processed securely."
            />

            <DecryptFeature
              icon={<FaKey />}
              title="Password Verification"
              text="Verify the password before requesting an OTP."
            />

            <DecryptFeature
              icon={<FaFingerprint />}
              title="OTP Verification"
              text="Your registered email provides an additional security layer."
            />
          </div>
        </aside>
      </main>

      {previewUrl && (
        <div role="dialog" aria-modal="true" aria-label="Temporary decrypted file preview" style={{ position: "fixed", inset: 0, zIndex: 99999, background: "#090d18", color: "white", display: "flex", flexDirection: "column" }} onContextMenu={(e) => e.preventDefault()}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 18px", gap: "12px", background: "#151c2b" }}>
            <strong style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Temporary Preview: {previewName}</strong>
            <button type="button" onClick={closePreview} style={{ border: "none", borderRadius: "8px", padding: "10px 16px", cursor: "pointer", background: "#c0392b", color: "white", fontWeight: 700 }}><FaTimes /> Close Preview</button>
          </div>
          <div style={{ flex: 1, minHeight: 0, position: "relative" }} onCopy={(e) => e.preventDefault()} onCut={(e) => e.preventDefault()} onDragStart={(e) => e.preventDefault()}>
            <iframe title="Decrypted file preview" src={previewUrl} style={{ width: "100%", height: "100%", border: 0, background: "white" }} sandbox="allow-same-origin" onLoad={() => {}} />
            <div style={{ position: "absolute", top: 0, right: 0, width: "100%", height: "4px", background: "transparent" }} />
          </div>
          <div style={{ padding: "8px 14px", textAlign: "center", background: "#151c2b", fontSize: "12px" }}>Temporary session • maximum 10 minutes • screenshots cannot be technically prevented</div>
        </div>
      )}

      <footer className="decrypt-footer">
        <span>🔐 CipherCore Security Suite</span>
        <span>Secure • Private • Protected</span>
        <span>© 2026</span>
      </footer>
    </div>
  );
}

function DecryptFeature({ icon, title, text }) {
  return (
    <div className="decrypt-feature">
      <div className="decrypt-feature-icon">{icon}</div>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
    </div>
  );
}
