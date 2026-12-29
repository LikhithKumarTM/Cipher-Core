
import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";

const API_BASE = "https://cipher-core-1.onrender.com/api/vault";

// =========================================================
// TOKEN HELPER
// =========================================================

const getToken = () => {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("jwt") ||
    ""
  );
};

const getHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
  "Content-Type": "application/json",
});

// =========================================================
// VAULT COMPONENT
// =========================================================

export default function Vault() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const selectForDecrypt = searchParams.get("selectFor") === "decrypt";

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionId, setActionId] = useState(null);
  const [shareFileRecord, setShareFileRecord] = useState(null);
  const [shareDays, setShareDays] = useState(7);
  const [shareUrl, setShareUrl] = useState("");
  const [shareExpiry, setShareExpiry] = useState("");

  // =======================================================
  // FETCH VAULT FILES
  // =======================================================

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Login token not found. Please log in again.");
      }

      const response = await fetch(`${API_BASE}/files`, {
        method: "GET",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load Vault files."
        );
      }

      setFiles(data.files || []);
    } catch (err) {
      setError(err.message || "Unable to load Vault.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // =======================================================
  // RENEW FILE RETENTION
  // =======================================================

  const selectFileForDecrypt = (file) => {
    if (!file || file.expired) {
      setError("This Vault file has expired and cannot be selected for decryption.");
      return;
    }

    // Vault records are marked encrypted independently of the display filename.
    // Normalize the filename for the Decrypt page without rejecting valid Vault records.
    const displayName = file.original_filename || file.filename || "encrypted_file";
    const filename = displayName.toLowerCase().endsWith(".cipher")
      ? displayName
      : `${displayName}.cipher`;

    navigate(`/decrypt?fileId=${encodeURIComponent(file.id)}&filename=${encodeURIComponent(filename)}`);
  };

  // =======================================================
  // SHARE MODAL AND LINK MANAGEMENT
  // =======================================================

  const openShareModal = (file) => {
    setShareFileRecord(file);
    setShareDays(7);
    setShareUrl("");
    setShareExpiry(file.share_expires_at || "");
    setError("");
    setMessage("");
  };

  const createShareLink = async () => {
    if (!shareFileRecord) return;
    setActionId(shareFileRecord.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${API_BASE}/share/${shareFileRecord.id}`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ expires_in_days: Number(shareDays) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to create share link.");
      setShareUrl(data.share_url || data.url || "");
      setShareExpiry(data.share_expires_at || "");
      await fetchFiles();
    } catch (err) {
      setError(err.message || "Unable to create share link.");
    } finally {
      setActionId(null);
    }
  };

  const copyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setMessage("Share link copied to clipboard.");
    } catch {
      setError("Clipboard access failed. Please copy the link manually.");
    }
  };

  const shareMessage = () => `Secure encrypted file shared via CipherCore: ${shareUrl}\nLink expires: ${formatDate(shareExpiry)}\nRecipient must use their own decryption credentials.`;

  const openWhatsApp = () => window.open(`https://wa.me/?text=${encodeURIComponent(shareMessage())}`, "_blank", "noopener,noreferrer");
  const openTelegram = () => window.open(`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`CipherCore secure file link (expires ${formatDate(shareExpiry)})`)}`, "_blank", "noopener,noreferrer");
  const openEmail = (provider = "") => {
    const subject = encodeURIComponent("CipherCore secure file link");
    const body = encodeURIComponent(shareMessage());
    const url = provider === "gmail"
      ? `https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`
      : provider === "outlook"
        ? `https://outlook.live.com/mail/0/deeplink/compose?subject=${subject}&body=${body}`
        : `mailto:?subject=${subject}&body=${body}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const openNativeShare = async () => {
    if (!shareUrl) return;
    const payload = { title: "CipherCore secure file", text: shareMessage(), url: shareUrl };
    if (navigator.share) {
      try { await navigator.share(payload); } catch (err) { if (err?.name !== "AbortError") setError("Unable to open the device share sheet."); }
    } else {
      await copyShareLink();
      setMessage("Native sharing is not supported here. Link copied instead.");
    }
  };

  const revokeShareLink = async () => {
    if (!shareFileRecord) return;
    setActionId(shareFileRecord.id);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/revoke-share/${shareFileRecord.id}`, {
        method: "POST", headers: getHeaders(),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to revoke share link.");
      setShareUrl(""); setShareExpiry("");
      setMessage(data.message || "Share link revoked.");
      await fetchFiles();
    } catch (err) { setError(err.message || "Unable to revoke link."); }
    finally { setActionId(null); }
  };

  // =======================================================
  // DELETE FILE
  // =======================================================

  const deleteFile = async (fileId) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this encrypted file?"
    );

    if (!confirmed) return;

    setActionId(fileId);
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_BASE}/delete/${fileId}`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete file."
        );
      }

      setMessage(data.message || "File deleted successfully.");

      await fetchFiles();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  };

  // =======================================================
  // FORMAT FILE SIZE
  // =======================================================

  const formatSize = (bytes) => {
    if (!bytes) return "0 B";

    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`;
    }

    if (bytes < 1024 * 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  // =======================================================
  // FORMAT DATE
  // =======================================================

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString();
  };

  // =======================================================
  // COUNTDOWN
  // =======================================================

  const getCountdown = (file) => {
    if (file.expired) {
      return "Expired";
    }

    const seconds = Number(file.remaining_seconds);

    if (!Number.isFinite(seconds)) {
      return `${file.remaining_days ?? 0} days`;
    }

    if (seconds <= 0) {
      return "Expired";
    }

    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    return `${days}d ${hours}h ${minutes}m`;
  };

  // =======================================================
  // UI
  // =======================================================

  return (
    <div className="vault-page">

      <div className="vault-header">

        <div>
          <h1>{selectForDecrypt ? "Select a File for Decryption" : "Secure Vault"}</h1>

          <p>
            Manage your encrypted files and their 30-day
            retention period.
          </p>
        </div>

        <button
          className="vault-refresh"
          onClick={fetchFiles}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>

      </div>

      <div className="vault-info">
        <div className="vault-info-icon">🔐</div>
        <div className="vault-info-copy">
          <h3>30-Day Secure Retention</h3>
          <p>Encrypted files are protected in your Vault. Using a file successfully resets its inactivity timer for another 30 days.</p>
        </div>
        <div className="vault-info-tag">
          <span className="vault-info-dot" />
          Secure Storage
        </div>
      </div>

      <div className="vault-stats">
        <div className="vault-stat">
          <span className="vault-stat-icon">📁</span>
          <div><small>Total Files</small><strong>{files.length}</strong></div>
        </div>
        <div className="vault-stat">
          <span className="vault-stat-icon green">🔒</span>
          <div><small>Protected</small><strong>{files.filter((f) => !f.expired).length}</strong></div>
        </div>
        <div className="vault-stat">
          <span className="vault-stat-icon red">⌛</span>
          <div><small>Expired</small><strong>{files.filter((f) => f.expired).length}</strong></div>
        </div>
      </div>

      {message && (
        <div className="vault-message success">
          {message}
        </div>
      )}

      {error && (
        <div className="vault-message error">
          {error}
        </div>
      )}

      {loading ? (

        <div className="vault-loading">
          Loading your encrypted files...
        </div>

      ) : files.length === 0 ? (

        <div className="vault-empty">

          <div className="vault-empty-icon">
            🔒
          </div>

          <h2>Your Vault is Empty</h2>

          <p>
            Your encrypted files will appear here
            after successful encryption.
          </p>

        </div>

      ) : (

        <div className="vault-grid">

          {files.map((file) => (

            <div
              className="vault-card"
              key={file.id}
            >

              <div className="vault-card-top">

                <div className="vault-file-icon">
                  📁
                </div>

                <span
                  className={`vault-status ${
                    file.expired
                      ? "expired"
                      : "active"
                  }`}
                >
                  {file.expired
                    ? "Expired"
                    : "Protected"}
                </span>

              </div>

              <h3
                className="vault-file-name"
                title={file.original_filename}
              >
                {file.original_filename}
              </h3>

              <div className="vault-details">

                <div className="vault-detail-row">
                  <span>File Size</span>
                  <strong>
                    {formatSize(file.file_size)}
                  </strong>
                </div>

                <div className="vault-detail-row">
                  <span>Status</span>
                  <strong>
                    {file.encryption_status || "Encrypted"}
                  </strong>
                </div>

                <div className="vault-detail-row">
                  <span>Uploaded</span>
                  <strong>
                    {formatDate(file.uploaded_at)}
                  </strong>
                </div>

                <div className="vault-detail-row">
                  <span>Last Used</span>
                  <strong>
                    {formatDate(file.last_accessed_at)}
                  </strong>
                </div>

                <div className="vault-detail-row">
                  <span>Expires</span>
                  <strong>
                    {formatDate(file.expires_at)}
                  </strong>
                </div>

              </div>

              <div className="vault-retention">

                <div className="vault-retention-heading">

                  <span>Retention Countdown</span>

                  <strong>
                    {getCountdown(file)}
                  </strong>

                </div>

                <div className="vault-progress">

                  <div
                    className={`vault-progress-fill ${
                      file.expired
                        ? "expired-fill"
                        : ""
                    }`}
                    style={{
                      width: file.expired
                        ? "0%"
                        : `${Math.min(
                            100,
                            Math.max(
                              0,
                              ((Number(file.remaining_seconds) || 0) /
                                (30 * 86400)) *
                                100
                            )
                          )}%`,
                    }}
                  />

                </div>

              </div>

              <div className="vault-actions">

                {selectForDecrypt && (
                  <button
                    className="vault-select-button"
                    onClick={() => selectFileForDecrypt(file)}
                    disabled={file.expired || actionId === file.id}
                    title={file.expired ? "Expired files cannot be selected" : "Select this file for decryption"}
                  >
                    {file.expired ? "Expired" : "Select for Decryption"}
                  </button>
                )}

                {!selectForDecrypt && <button
                  className="vault-use-button"
                  onClick={() => selectFileForDecrypt(file)}
                  disabled={actionId === file.id || file.expired}
                >
                  Use File / Decrypt
                </button>}

                {!selectForDecrypt && <button
                  className="vault-share-button"
                  onClick={() => openShareModal(file)}
                  disabled={actionId === file.id || file.expired}
                >Share</button>}

                {!selectForDecrypt && <button
                  className="vault-delete-button"
                  onClick={() => deleteFile(file.id)}
                  disabled={actionId === file.id}
                >Delete</button>}

              </div>

            </div>

          ))}

        </div>

      )}

      {shareFileRecord && (
        <div className="vault-share-overlay" role="dialog" aria-modal="true" aria-label="Share encrypted file">
          <div className="vault-share-modal">
            <button className="vault-share-close" onClick={() => setShareFileRecord(null)} aria-label="Close share dialog">×</button>
            <h2>Share File</h2>
            <p className="vault-share-filename">{shareFileRecord.original_filename}</p>
            <label htmlFor="vault-share-days">Link access duration</label>
            <select id="vault-share-days" value={shareDays} onChange={(e) => setShareDays(Number(e.target.value))} disabled={!!shareUrl}>
              <option value={1}>1 day</option><option value={7}>7 days</option><option value={30}>30 days</option>
            </select>
            {!shareUrl ? (
              <button className="vault-share-primary" onClick={createShareLink} disabled={actionId === shareFileRecord.id}>
                {actionId === shareFileRecord.id ? "Creating..." : "Create Share Link"}
              </button>
            ) : (
              <>
                <label>Share link</label>
                <input className="vault-share-url" readOnly value={shareUrl} onFocus={(e) => e.target.select()} />
                <p className="vault-share-expiry">Link expires: {formatDate(shareExpiry)}</p>
                <button className="vault-share-primary" onClick={copyShareLink}>Copy Link</button>
                <div className="vault-share-apps" aria-label="Share using an app">
                  <button type="button" className="vault-share-app whatsapp" onClick={openWhatsApp}><span className="vault-share-app-icon">✆</span><span>WhatsApp</span></button>
                  <button type="button" className="vault-share-app gmail" onClick={() => openEmail("gmail")}><span className="vault-share-app-icon">✉</span><span>Gmail</span></button>
                  <button type="button" className="vault-share-app telegram" onClick={openTelegram}><span className="vault-share-app-icon">➤</span><span>Telegram</span></button>
                  <button type="button" className="vault-share-app outlook" onClick={() => openEmail("outlook")}><span className="vault-share-app-icon">▣</span><span>Outlook</span></button>
                  <button type="button" className="vault-share-app messages" onClick={() => openEmail()}><span className="vault-share-app-icon">▤</span><span>Messages / SMS</span></button>
                  <button type="button" className="vault-share-app other" onClick={openNativeShare}><span className="vault-share-app-icon">↗</span><span>Other Apps</span></button>
                </div>
                <details className="vault-share-manage">
                  <summary>Manage share link</summary>
                  <p>Revoke this link to immediately disable access.</p>
                  <button className="vault-share-revoke" onClick={revokeShareLink} disabled={actionId === shareFileRecord.id}>{actionId === shareFileRecord.id ? "Revoking..." : "Revoke Link"}</button>
                </details>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`

        .vault-page {
          padding: clamp(18px, 3vw, 34px);
          min-height: 100vh;
          color: #19152b;
          background: transparent;
          max-width: 1500px;
          margin: 0 auto;
        }

        .vault-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 30px;
        }

        .vault-header h1 {
          margin: 0 0 10px;
          font-size: clamp(25px, 2.5vw, 32px);
          font-weight: 800;
          letter-spacing: -0.6px;
        }

        .vault-header p {
          color: #94a3b8;
          margin: 0;
        }

        .vault-refresh {
          padding: 11px 18px;
          background: linear-gradient(135deg, #166534, #15803d);
          color: white;
          border: 1px solid rgba(74,222,128,.25);
          border-radius: 11px;
          cursor: pointer;
          font-weight: 600;
        }

        .vault-refresh:hover {
          background: #15803d;
        }

        .vault-refresh:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .vault-info {
          display: flex;
          align-items: center;
          gap: 18px;
          background: #ffffff;
          border: 1px solid rgba(74,222,128,.2);
          border-radius: 16px;
          padding: 22px;
          margin-bottom: 22px;
          position: relative;
          overflow: hidden;
        }

        .vault-info-icon {
          font-size: 30px;
          width: 54px; height: 54px; display: grid; place-items: center;
          border-radius: 15px; background: rgba(22,163,74,.12);
          border: 1px solid rgba(74,222,128,.2); flex-shrink: 0;
        }
        .vault-info-copy { flex: 1; }
        .vault-info-tag { font-size: 12px; font-weight: 700; color: #0a9a68; display:flex; align-items:center; gap:8px; white-space:nowrap; }
        .vault-info-dot { width:8px;height:8px;border-radius:50%;background:#4ade80;box-shadow:0 0 10px #4ade80; }
        .vault-stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; margin:0 0 26px; }
        .vault-stat { display:flex;align-items:center;gap:15px;padding:18px 20px;border-radius:15px;
          background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.14); }
        .vault-stat-icon { display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:rgba(59,130,246,.12);font-size:20px; }
        .vault-stat-icon.green { background:rgba(22,163,74,.13); }
        .vault-stat-icon.red { background:rgba(220,38,38,.12); }
        .vault-stat small { display:block;color:#94a3b8;font-size:12px;margin-bottom:4px; }
        .vault-stat strong { font-size:23px; }

        .vault-info h3 {
          margin: 0 0 8px;
          color: #4ade80;
        }

        .vault-info p {
          color: #cbd5e1;
          margin: 0;
          line-height: 1.6;
        }

        .vault-message {
          padding: 14px 18px;
          border-radius: 10px;
          margin-bottom: 20px;
        }

        .vault-message.success {
          background: rgba(22, 163, 74, 0.12);
          border: 1px solid rgba(22,163,74,.35);
          color: #0a9a68;
        }

        .vault-message.error {
          background: rgba(220, 38, 38, 0.12);
          border: 1px solid rgba(220,38,38,.35);
          color: #fca5a5;
        }

        .vault-loading {
          text-align: center;
          padding: 80px 20px;
          color: #94a3b8;
        }

        .vault-empty {
          text-align: center;
          padding: 80px 20px;
          background: rgba(15, 23, 42, 0.6);
          border: 1px dashed #334155;
          border-radius: 20px;
        }

        .vault-empty-icon {
          font-size: 60px;
          margin-bottom: 20px;
        }

        .vault-empty h2 {
          margin-bottom: 10px;
        }

        .vault-empty p {
          color: #94a3b8;
        }

        .vault-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
          gap: 24px;
          align-items: stretch;
        }

        .vault-card {
          background: #ffffff;
          border: 1px solid rgba(148,163,184,.16);
          border-radius: 18px;
          padding: 22px;
          box-shadow: 0 10px 28px rgba(0,0,0,.14);
          transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .vault-card:hover {
          transform: translateY(-4px);
          border-color: rgba(74,222,128,.45);
          box-shadow: 0 16px 34px rgba(0,0,0,.22);
        }

        .vault-card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .vault-file-icon {
          font-size: 32px;
        }

        .vault-status {
          padding: 7px 12px;
          border-radius: 30px;
          font-size: 12px;
          font-weight: 700;
        }

        .vault-status.active {
          color: #0a9a68;
          background: rgba(22, 163, 74, 0.15);
          border: 1px solid #166534;
        }

        .vault-status.expired {
          color: #fca5a5;
          background: rgba(220, 38, 38, 0.15);
          border: 1px solid #991b1b;
        }

        .vault-file-name {
          font-size: 17px;
          margin: 0 0 22px;
          word-break: break-word;
          letter-spacing: -.2px;
          line-height: 1.45;
        }

        .vault-details {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .vault-detail-row {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          font-size: 13px;
        }

        .vault-detail-row span {
          color: #94a3b8;
        }

        .vault-detail-row strong {
          color: #201a35;
          text-align: right;
          max-width: 65%;
          word-break: break-word;
        }

        .vault-retention {
          margin-top: 24px;
          margin-top: 22px;
          padding: 16px;
          background: #f6f1ff;
          border: 1px solid rgba(148,163,184,.1);
          border-radius: 12px;
        }

        .vault-retention-heading {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 12px;
          font-size: 13px;
        }

        .vault-retention-heading span {
          color: #94a3b8;
        }

        .vault-retention-heading strong {
          color: #4ade80;
        }

        .vault-progress {
          height: 8px;
          background: #e7dcff;
          border-radius: 10px;
          overflow: hidden;
        }

        .vault-progress-fill {
          height: 100%;
          background: linear-gradient(
            90deg,
            #16a34a,
            #4ade80
          );
          border-radius: 10px;
          transition: width 0.3s ease;
        }

        .vault-progress-fill.expired-fill {
          background: #dc2626;
        }

        .vault-actions {
          display: flex;
          gap: 12px;
          margin-top: 22px;
        }

        .vault-actions button {
          flex: 1;
          padding: 12px;
          border-radius: 10px;
          border: none;
          cursor: pointer;
          font-weight: 700;
          transition: 0.2s;
        }

        .vault-use-button {
          background: linear-gradient(135deg, #6846f5, #b43df0);
          color: white;
        }

        .vault-use-button:hover {
          background: #15803d;
        }

        .vault-select-button {
          background: linear-gradient(135deg, #6846f5, #b43df0);
          color: white;
        }

        .vault-select-button:hover {
          background: #1d4ed8;
        }

        .vault-delete-button {
          background: linear-gradient(135deg, #7f1d1d, #b91c1c);
          color: white;
        }

        .vault-delete-button:hover {
          background: #dc2626;
        }

        .vault-actions button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* CipherCore unified light-lavender UI */
        .vault-page {
          color: #19152b !important;
          background: linear-gradient(135deg, #f6f2ff 0%, #f2edff 45%, #fbf8ff 100%) !important;
          padding: clamp(20px, 3vw, 42px) !important;
          min-height: 100vh !important;
          width: 100% !important;
          max-width: none !important;
          margin: 0 !important;
          box-sizing: border-box !important;
        }
        .vault-header h1 {
          color: #171326 !important;
          font-weight: 850 !important;
          letter-spacing: -1.5px !important;
          background: linear-gradient(90deg, #171326, #7043ef, #b044f3) !important;
          -webkit-background-clip: text !important;
          background-clip: text !important;
          -webkit-text-fill-color: transparent !important;
        }
        .vault-header p { color: #827b9b !important; }
        .vault-refresh, .vault-use-button, .vault-select-button {
          background: linear-gradient(135deg, #6846f5, #b43df0) !important;
          color: #fff !important;
          box-shadow: 0 8px 22px rgba(117, 68, 245, .18) !important;
        }
        .vault-refresh:hover, .vault-use-button:hover, .vault-select-button:hover {
          filter: brightness(1.06) !important;
          transform: translateY(-1px);
        }
        .vault-info, .vault-stat, .vault-card, .vault-empty {
          background: #ffffff !important;
          color: #1c1730 !important;
          border: 1px solid #e8defe !important;
          box-shadow: 0 12px 34px rgba(103, 74, 180, .08) !important;
          backdrop-filter: blur(12px);
        }
        .vault-info { border-radius: 24px !important; }
        .vault-info-icon, .vault-stat-icon, .vault-file-icon {
          background: linear-gradient(135deg, #efe7ff, #f8eaff) !important;
          border: 1px solid #e6d7ff !important;
          color: #7546f5 !important;
        }
        .vault-info-copy h3 { color: #7043ef !important; }
        .vault-info-copy p, .vault-info-tag, .vault-stat small,
        .vault-detail-row span, .vault-retention-heading span {
          color: #837b9c !important;
        }
        .vault-info-dot { background: #17b989 !important; box-shadow: 0 0 10px #17b989 !important; }
        .vault-stat strong, .vault-file-name, .vault-detail-row strong {
          color: #201a35 !important;
        }
        .vault-stat { border-radius: 20px !important; }
        .vault-card { border-radius: 24px !important; padding: 24px !important; }
        .vault-card:hover { border-color: #cbb4ff !important; box-shadow: 0 18px 42px rgba(112, 67, 239, .13) !important; transform: translateY(-3px); }
        .vault-status.active { background: #e9fbf4 !important; color: #0a9a68 !important; border: 1px solid #c8f3df !important; }
        .vault-status.expired { background: #fff0f3 !important; color: #d43b5d !important; border: 1px solid #ffd8e1 !important; }
        .vault-retention { background: #f6f1ff !important; border: 1px solid #e7dcff !important; border-radius: 16px !important; }
        .vault-retention-heading strong { color: #7446f4 !important; }
        .vault-progress { background: #e7dcff !important; }
        .vault-progress-fill { background: linear-gradient(90deg, #7044f3, #b044f3) !important; }
        .vault-progress-fill.expired-fill { background: #e64c70 !important; }
        .vault-delete-button { background: linear-gradient(135deg, #f04462, #d52d4e) !important; color: #fff !important; box-shadow: 0 8px 22px rgba(220, 48, 83, .12) !important; }
        .vault-delete-button:hover { filter: brightness(1.06) !important; }
        .vault-message.success { background: #e9fbf4 !important; color: #0b9868 !important; border-color: #c8f3df !important; }
        .vault-message.error { background: #fff0f3 !important; color: #d43b5d !important; border-color: #ffd8e1 !important; }
        .vault-loading { color: #827b9b !important; }
        .vault-empty h2 { color: #201a35 !important; }
        .vault-empty p { color: #827b9b !important; }

        @media (max-width: 600px) {

          .vault-page {
            padding: 16px;
          }

          .vault-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .vault-grid {
            grid-template-columns: 1fr;
          }
          .vault-stats { grid-template-columns: 1fr; gap: 10px; }
          .vault-info-tag { display:none; }

          .vault-detail-row {
            font-size: 12px;
          }

        }

        @media (max-width: 900px) {
          .vault-stats { grid-template-columns: 1fr; }
          .vault-info { align-items: flex-start; flex-wrap: wrap; }
          .vault-info-tag { width: 100%; margin-left: 72px; }
        }
        @media (max-width: 600px) {
          .vault-page { padding: 16px !important; }
          .vault-header { align-items: flex-start; flex-direction: column; }
          .vault-refresh { width: 100%; }
          .vault-card { padding: 18px !important; }
          .vault-detail-row { font-size: 12px; }
          .vault-actions { flex-direction: column; }
        }


        .vault-share-button { padding:10px 15px; border:0; border-radius:10px; background:#0f766e; color:white; font-weight:700; cursor:pointer; }
        .vault-share-overlay { position:fixed; inset:0; z-index:10000; background:rgba(8,10,20,.72); display:grid; place-items:center; padding:20px; }
        .vault-share-modal { position:relative; width:min(100%,480px); background:#f7f4ff; color:#201936; border:1px solid #d8c9ff; border-radius:20px; padding:26px; box-shadow:0 25px 80px rgba(0,0,0,.4); }
        .vault-share-modal h2 { margin:0 0 10px; } .vault-share-filename { font-weight:700; overflow-wrap:anywhere; margin-bottom:20px; }
        .vault-share-modal label { display:block; font-weight:700; margin:12px 0 8px; } .vault-share-modal select,.vault-share-url { width:100%; box-sizing:border-box; padding:12px; border:1px solid #c8b8ef; border-radius:10px; background:white; color:#241b3b; }
        .vault-share-primary,.vault-share-revoke { width:100%; padding:12px; margin-top:12px; border:0; border-radius:10px; font-weight:800; cursor:pointer; color:white; background:#6d28d9; }
        .vault-share-revoke { background:#b91c1c; } .vault-share-close { position:absolute; right:14px; top:12px; border:0; background:transparent; font-size:26px; cursor:pointer; color:#4b3b6d; }
        .vault-share-expiry { font-size:13px; color:#5b4b79; }
        .vault-share-apps { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; margin-top:16px; }
        .vault-share-app { border:1px solid #d9c9f2; background:#fff; color:#30234b; border-radius:12px; padding:12px 8px; display:flex; flex-direction:column; align-items:center; gap:6px; cursor:pointer; font-weight:700; font-size:12px; transition:transform .15s,box-shadow .15s; }
        .vault-share-app:hover { transform:translateY(-2px); box-shadow:0 6px 16px rgba(75,40,120,.12); }
        .vault-share-app-icon { display:grid; place-items:center; width:36px; height:36px; border-radius:50%; font-size:22px; font-weight:800; }
        .whatsapp .vault-share-app-icon { background:#dcfce7; color:#15803d; } .gmail .vault-share-app-icon { background:#fee2e2; color:#b91c1c; } .telegram .vault-share-app-icon { background:#dbeafe; color:#0369a1; } .outlook .vault-share-app-icon { background:#dbeafe; color:#1d4ed8; } .messages .vault-share-app-icon { background:#f3e8ff; color:#7e22ce; } .other .vault-share-app-icon { background:#ede9fe; color:#6d28d9; }
        .vault-share-manage { margin-top:18px; border-top:1px solid #d8c9ff; padding-top:12px; font-size:13px; }
        .vault-share-manage summary { cursor:pointer; font-weight:800; color:#5b4384; } .vault-share-manage p { color:#6b5b85; }
        @media (max-width:400px) { .vault-share-apps { grid-template-columns:repeat(2,minmax(0,1fr)); } }

      `}</style>

    </div>
  );
}
