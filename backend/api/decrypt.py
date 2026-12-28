
import os
import base64
import hashlib
import logging
import mimetypes
import uuid

from datetime import datetime, timedelta

from flask import Blueprint, request, jsonify, send_file
from cryptography.fernet import Fernet, InvalidToken
from flask_jwt_extended import decode_token

from database.database import db
from models.file import File
from models.otp import OTP
from services.activity_logger import create_activity_log


decrypt = Blueprint("decrypt", __name__)
logger = logging.getLogger(__name__)


# =========================================================
# FOLDERS
# =========================================================
BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

DECRYPTED_FOLDER = os.path.join(BASE_DIR, "decrypted")
os.makedirs(DECRYPTED_FOLDER, exist_ok=True)

# Vault retention: successful use renews the file retention window.
RETENTION_DAYS = 30


# =========================================================
# ACTIVITY LOGGING
# =========================================================
def log_decryption_failure(user_id, description):
    """Record a failed decryption-related operation."""
    if not user_id:
        return False

    try:
        return create_activity_log(
            user_id=user_id,
            action="Decryption Failed",
            description=description,
            ip_address=request.remote_addr or "127.0.0.1"
        )
    except Exception:
        logger.exception("Unable to record decryption failure")
        return False


def failure_response(user_id, message, status_code, description):
    """Log a failure and return the expected API response."""
    log_decryption_failure(user_id, description)
    return jsonify({"message": message}), status_code


# =========================================================
# KEY - MUST MATCH api/encrypt.py
# =========================================================
def generate_key(password):
    password_hash = hashlib.sha256(
        password.encode("utf-8")
    ).digest()

    return base64.urlsafe_b64encode(password_hash)


# =========================================================
# JWT USER
# =========================================================
def get_current_user():
    auth_header = request.headers.get("Authorization", "")

    if not auth_header.startswith("Bearer "):
        return None

    token = auth_header.split(" ", 1)[1]

    try:
        payload = decode_token(token)
        user_id = payload.get("sub")

        if user_id is None:
            return None

        return {"id": int(user_id)}

    except Exception:
        logger.warning("JWT authentication failed")
        return None


# =========================================================
# AUTHENTICATION HELPER
# =========================================================
def require_user():
    user = get_current_user()

    if not user:
        return None, (
            jsonify({
                "message": "Authentication required. Please log in again."
            }),
            401
        )

    return user, None


# =========================================================
# VALIDATE ENCRYPTED FILE INPUT
# =========================================================
def read_encrypted_file():
    if "file" not in request.files:
        return None, None, (
            jsonify({"message": "Please select an encrypted file."}),
            400
        )

    uploaded_file = request.files["file"]
    filename = os.path.basename(uploaded_file.filename or "")

    if not filename:
        return None, None, (
            jsonify({"message": "Invalid file."}),
            400
        )

    if not filename.lower().endswith(".cipher"):
        return None, None, (
            jsonify({"message": "Only .cipher files are allowed."}),
            400
        )

    encrypted_data = uploaded_file.read()

    if not encrypted_data:
        return None, None, (
            jsonify({"message": "The encrypted file is empty."}),
            400
        )

    return filename, encrypted_data, None


# =========================================================
# CHECK PASSWORD AGAINST SELECTED FILE
# POST /api/decrypt/verify-password
# =========================================================
@decrypt.route("/verify-password", methods=["POST"])
def verify_password():
    user, auth_error = require_user()

    if auth_error:
        return auth_error

    user_id = user["id"]

    try:
        password = request.form.get("password", "")

        if not password:
            return failure_response(
                user_id,
                "Please enter your decryption password.",
                400,
                "Password verification failed: missing password."
            )

        filename, encrypted_data, file_error = read_encrypted_file()

        if file_error:
            log_decryption_failure(
                user_id,
                "Password verification rejected: invalid file input."
            )
            return file_error

        # Check ownership before attempting decryption.
        file_record = File.query.filter_by(
            encrypted_filename=filename
        ).first()

        if file_record and file_record.user_id != user_id:
            return failure_response(
                user_id,
                "You are not authorized to access this file.",
                403,
                "Password verification rejected: unauthorized file access."
            )

        cipher = Fernet(generate_key(password))

        try:
            # Verify in memory; do not save plaintext here.
            cipher.decrypt(encrypted_data)

        except InvalidToken:
            return failure_response(
                user_id,
                "Incorrect password or corrupted encrypted file.",
                400,
                "Password verification failed: invalid password or ciphertext."
            )

        return jsonify({
            "verified": True,
            "message": "Password verified successfully."
        }), 200

    except Exception as exc:
        db.session.rollback()
        logger.exception("Password verification failed")

        return failure_response(
            user_id,
            "Password verification failed.",
            500,
            f"Password verification encountered {type(exc).__name__}."
        )


# =========================================================
# HOME
# GET /api/decrypt/
# =========================================================
@decrypt.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "CipherCore Decryption API",
        "status": "active"
    }), 200


# =========================================================
# DECRYPT FILE
# POST /api/decrypt/decrypt
# Requires a valid, unused, unexpired OTP
# =========================================================
@decrypt.route("/decrypt", methods=["POST"])
def decrypt_file():
    user, auth_error = require_user()

    if auth_error:
        return auth_error

    user_id = user["id"]
    save_path = None
    created_path = False

    try:
        # 1. PASSWORD
        password = request.form.get("password", "")

        if not password:
            return failure_response(
                user_id,
                "Password is required.",
                400,
                "Decryption rejected: missing password."
            )

        # 2. ENCRYPTED FILE
        encrypted_name, encrypted_data, file_error = (
            read_encrypted_file()
        )

        if file_error:
            log_decryption_failure(
                user_id,
                "Decryption rejected: invalid encrypted file input."
            )
            return file_error

        # 3. CHECK FILE OWNERSHIP BEFORE DECRYPTING
        file_record = File.query.filter_by(
            user_id=user_id,
            encrypted_filename=encrypted_name
        ).first()

        other_owner_record = File.query.filter(
            File.encrypted_filename == encrypted_name,
            File.user_id != user_id
        ).first()

        if other_owner_record and not file_record:
            return failure_response(
                user_id,
                "You are not authorized to decrypt this file.",
                403,
                "Decryption rejected: unauthorized file access."
            )

        # 4. OTP VALIDATION
        code = str(request.form.get("otp", "")).strip()

        if not code.isdigit() or len(code) != 6:
            return failure_response(
                user_id,
                "A valid six-digit OTP is required.",
                400,
                "Decryption rejected: invalid OTP format."
            )

        saved_otp = (
            OTP.query.filter_by(
                user_id=user_id,
                otp_code=code,
                is_used=False
            )
            .order_by(OTP.id.desc())
            .first()
        )

        if not saved_otp:
            return failure_response(
                user_id,
                "Invalid OTP. Please request a new OTP.",
                400,
                "Decryption rejected: OTP invalid or already used."
            )

        if datetime.utcnow() >= saved_otp.expires_at:
            saved_otp.is_used = True
            db.session.commit()

            return failure_response(
                user_id,
                "OTP expired. Please request a new OTP.",
                400,
                "Decryption rejected: OTP expired."
            )

        # 5. DECRYPT IN MEMORY
        cipher = Fernet(generate_key(password))

        try:
            decrypted_data = cipher.decrypt(encrypted_data)

        except InvalidToken:
            return failure_response(
                user_id,
                "Invalid password or corrupted encrypted file.",
                400,
                "Decryption failed: invalid password or ciphertext."
            )

        # 6. ORIGINAL FILE NAME
        original_name = encrypted_name[:-len(".cipher")]

        # 7. SAVE WITHOUT OVERWRITING EXISTING OUTPUT
        # A unique filename preserves existing decrypted files.
        save_name = (
            f"{os.path.splitext(original_name)[0]}_"
            f"{os.urandom(8).hex()}"
            f"{os.path.splitext(original_name)[1]}"
        )

        save_path = os.path.join(DECRYPTED_FOLDER, save_name)

        with open(save_path, "xb") as output_file:
            created_path = True
            output_file.write(decrypted_data)

        # 8. UPDATE OTP AND DATABASE STATUS
        saved_otp.is_used = True

        if file_record:
            file_record.encryption_status = "Decrypted"

            # Renew Vault retention after successful decryption.
            now = datetime.utcnow()
            if hasattr(file_record, "last_accessed_at"):
                file_record.last_accessed_at = now
            if hasattr(file_record, "expires_at"):
                file_record.expires_at = now + timedelta(days=RETENTION_DAYS)

        db.session.commit()

        # 9. SUCCESS ACTIVITY
        create_activity_log(
            user_id=user_id,
            action="File Decrypted",
            description=f"{original_name} decrypted successfully",
            ip_address=request.remote_addr or "127.0.0.1"
        )

        # 10. DOWNLOAD
        # Keep the original download filename for compatibility.
        return send_file(
            save_path,
            as_attachment=True,
            download_name=original_name,
            mimetype="application/octet-stream"
        )

    except Exception as exc:
        db.session.rollback()
        logger.exception("Decryption operation failed")

        # Only remove the new output created by this request.
        if created_path and save_path:
            try:
                if os.path.isfile(save_path):
                    os.remove(save_path)
            except OSError:
                logger.exception(
                    "Could not clean up newly created decrypted output"
                )

        log_decryption_failure(
            user_id,
            f"Decryption operation failed ({type(exc).__name__})."
        )

        return jsonify({
            "message": "Decryption failed. Please check the server logs."
        }), 500


# =========================================================
# TEMPORARY PREVIEW SESSIONS (10-minute maximum)
# Sessions are held in process memory; decrypted files are stored only
# temporarily and are removed on close/expiry or opportunistic cleanup.
# =========================================================
PREVIEW_FOLDER = os.path.join(BASE_DIR, "preview_temp")
os.makedirs(PREVIEW_FOLDER, exist_ok=True)
PREVIEW_SECONDS = 600
PREVIEW_SESSIONS = {}
PREVIEW_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".txt", ".md", ".json", ".csv"}


def _remove_preview(session_id):
    entry = PREVIEW_SESSIONS.pop(session_id, None)
    if entry:
        try:
            if os.path.isfile(entry.get("path", "")):
                os.remove(entry["path"])
        except OSError:
            logger.exception("Preview temporary-file cleanup failed")


def _cleanup_expired_previews():
    now = datetime.utcnow()
    for sid, entry in list(PREVIEW_SESSIONS.items()):
        if now >= entry["expires_at"]:
            _remove_preview(sid)


def _preview_mime(filename):
    ext = os.path.splitext(filename.lower())[1]
    if ext == ".md": return "text/plain; charset=utf-8"
    if ext == ".csv": return "text/plain; charset=utf-8"
    if ext == ".json": return "application/json"
    if ext == ".txt": return "text/plain; charset=utf-8"
    return mimetypes.guess_type(filename)[0] or "application/octet-stream"


@decrypt.route("/preview-start", methods=["POST"])
def preview_start():
    user, auth_error = require_user()
    if auth_error: return auth_error
    user_id = user["id"]
    _cleanup_expired_previews()
    try:
        password = request.form.get("password", "")
        code = str(request.form.get("otp", "")).strip()
        encrypted_name, encrypted_data, file_error = read_encrypted_file()
        if file_error: return file_error
        if not password:
            return failure_response(user_id, "Password is required.", 400, "Preview rejected: missing password.")
        if not code.isdigit() or len(code) != 6:
            return failure_response(user_id, "A valid six-digit OTP is required.", 400, "Preview rejected: invalid OTP format.")

        file_record = File.query.filter_by(user_id=user_id, encrypted_filename=encrypted_name).first()
        other_owner = File.query.filter(File.encrypted_filename == encrypted_name, File.user_id != user_id).first()
        if other_owner and not file_record:
            return failure_response(user_id, "You are not authorized to preview this file.", 403, "Preview rejected: unauthorized file access.")

        original_name = encrypted_name[:-7] if encrypted_name.lower().endswith(".cipher") else encrypted_name
        ext = os.path.splitext(original_name.lower())[1]
        if ext not in PREVIEW_EXTENSIONS:
            return failure_response(user_id, "Preview is not supported for this file type.", 415, f"Preview rejected: unsupported extension {ext}.")

        saved_otp = OTP.query.filter_by(user_id=user_id, otp_code=code, is_used=False).order_by(OTP.id.desc()).first()
        if not saved_otp:
            return failure_response(user_id, "Invalid OTP. Please request a new OTP.", 400, "Preview rejected: OTP invalid or already used.")
        if datetime.utcnow() >= saved_otp.expires_at:
            saved_otp.is_used = True
            db.session.commit()
            return failure_response(user_id, "OTP expired. Please request a new OTP.", 400, "Preview rejected: OTP expired.")

        try:
            decrypted_data = Fernet(generate_key(password)).decrypt(encrypted_data)
        except InvalidToken:
            return failure_response(user_id, "Invalid password or corrupted encrypted file.", 400, "Preview rejected: invalid password/ciphertext.")

        # Preview does not consume the OTP so the existing download flow
        # remains available after preview; the normal decrypt endpoint consumes it.

        sid = uuid.uuid4().hex
        temp_path = os.path.join(PREVIEW_FOLDER, sid + ext)
        with open(temp_path, "xb") as f:
            f.write(decrypted_data)
        expires = datetime.utcnow() + timedelta(seconds=PREVIEW_SECONDS)
        PREVIEW_SESSIONS[sid] = {"user_id": user_id, "path": temp_path, "filename": original_name, "expires_at": expires}
        create_activity_log(user_id=user_id, action="Preview Started", description=f"Temporary preview started for {original_name} (10-minute maximum)", ip_address=request.remote_addr or "127.0.0.1")
        return jsonify({"session_id": sid, "filename": original_name, "expires_in": PREVIEW_SECONDS}), 201
    except Exception as exc:
        db.session.rollback()
        logger.exception("Preview start failed")
        log_decryption_failure(user_id, f"Preview start failed ({type(exc).__name__}).")
        return jsonify({"message": "Unable to start preview."}), 500


@decrypt.route("/preview-content/<session_id>", methods=["GET"])
def preview_content(session_id):
    user, auth_error = require_user()
    if auth_error: return auth_error
    _cleanup_expired_previews()
    entry = PREVIEW_SESSIONS.get(session_id)
    if not entry or entry["user_id"] != user["id"]:
        return jsonify({"message": "Preview session expired or unavailable."}), 410
    if datetime.utcnow() >= entry["expires_at"]:
        _remove_preview(session_id)
        return jsonify({"message": "Preview session expired."}), 410
    return send_file(entry["path"], as_attachment=False, download_name=entry["filename"], mimetype=_preview_mime(entry["filename"]), max_age=0)


@decrypt.route("/preview-close/<session_id>", methods=["POST"])
def preview_close(session_id):
    user, auth_error = require_user()
    if auth_error: return auth_error
    entry = PREVIEW_SESSIONS.get(session_id)
    if entry and entry["user_id"] == user["id"]:
        filename = entry.get("filename", "preview")
        _remove_preview(session_id)
        try:
            create_activity_log(user_id=user["id"], action="Preview Closed", description=f"Temporary preview closed for {filename}", ip_address=request.remote_addr or "127.0.0.1")
        except Exception: logger.exception("Preview close activity log failed")
    return jsonify({"message": "Preview session closed."}), 200
