
import os
import base64
import hashlib
import re
import logging

from datetime import datetime

from flask import Blueprint, request, jsonify
from cryptography.fernet import Fernet
from flask_jwt_extended import decode_token

from database.database import db
from models.file import File
from models.user import User
from models.otp import OTP
from services.activity_logger import create_activity_log


# =========================================================
# BLUEPRINT
# =========================================================

encrypt = Blueprint("encrypt", __name__)
logger = logging.getLogger(__name__)


# =========================================================
# ENCRYPTED FOLDER
# =========================================================

BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

ENCRYPTED_FOLDER = os.path.join(BASE_DIR, "encrypted")

os.makedirs(ENCRYPTED_FOLDER, exist_ok=True)


# =========================================================
# ACTIVITY LOGGING
# =========================================================

def log_encryption_failure(user_id, description):

    if not user_id:
        return False

    try:
        return create_activity_log(
            user_id=user_id,
            action="Encryption Failed",
            description=description,
            ip_address=request.remote_addr or "127.0.0.1"
        )

    except Exception:
        logger.exception("Unable to record encryption failure")
        return False


def encryption_error(user_id, message, status_code, description):

    log_encryption_failure(user_id, description)

    return jsonify({
        "message": message
    }), status_code


# =========================================================
# PASSWORD VALIDATION
# =========================================================

def valid_password(password):

    return bool(
        password
        and len(password) >= 8
        and re.search(r"[A-Z]", password)
        and re.search(r"[a-z]", password)
        and re.search(r"[0-9]", password)
        and re.search(r"[^A-Za-z0-9]", password)
    )


# =========================================================
# KEY GENERATION
# PRESERVES EXISTING DERIVATION
# =========================================================

def generate_key(password):

    password_hash = hashlib.sha256(
        password.encode("utf-8")
    ).digest()

    return base64.urlsafe_b64encode(password_hash)


# =========================================================
# AUTHENTICATION
# =========================================================

def get_current_user():

    auth_header = request.headers.get("Authorization", "")

    if not auth_header.startswith("Bearer "):
        return None

    token = auth_header.split(" ", 1)[1].strip()

    if not token:
        return None

    try:

        payload = decode_token(token)

        user_id = int(payload["sub"])

        return db.session.get(User, user_id)

    except Exception:

        logger.warning("JWT authentication failed")

        return None


# =========================================================
# HOME
# =========================================================

@encrypt.route("/", methods=["GET"])
def home():

    return jsonify({
        "message": "CipherCore Encryption API",
        "status": "active"
    }), 200


# =========================================================
# ENCRYPT FILE
# =========================================================

@encrypt.route("/encrypt", methods=["POST"])
def encrypt_file():

    user = get_current_user()

    user_id = user.id if user else None

    encrypted_path = None
    created_path = False

    try:

        # =================================================
        # 1. AUTHENTICATION
        # =================================================

        if not user:

            return jsonify({
                "message": "Authentication required"
            }), 401


        # =================================================
        # 2. FILE VALIDATION
        # =================================================

        if "file" not in request.files:

            return encryption_error(
                user_id,
                "Please select a file",
                400,
                "Encryption rejected: no file provided."
            )


        uploaded_file = request.files["file"]

        if not uploaded_file.filename:

            return encryption_error(
                user_id,
                "Invalid file",
                400,
                "Encryption rejected: missing filename."
            )


        original_name = os.path.basename(
            uploaded_file.filename
        )

        if original_name in ("", ".", ".."):

            return encryption_error(
                user_id,
                "Invalid filename",
                400,
                "Encryption rejected: invalid filename."
            )


        # =================================================
        # 3. DEVICE MODE
        # =================================================

        device_type = request.form.get(
            "device_type",
            "local"
        ).strip().lower()


        if device_type not in ("local", "usb"):

            return encryption_error(
                user_id,
                "Invalid device type",
                400,
                "Encryption rejected: invalid device type."
            )


        if device_type == "usb":

            device_label = "USB / External Device"

        else:

            device_label = "Local Device"


        # =================================================
        # 4. PASSWORD VALIDATION
        # =================================================

        password = request.form.get("password", "")

        if not valid_password(password):

            return encryption_error(
                user_id,
                (
                    "Password must contain at least 8 characters, "
                    "an uppercase letter, a lowercase letter, "
                    "a number, and a special character."
                ),
                400,
                "Encryption rejected: password requirements not met."
            )


        # =================================================
        # 5. OTP FORMAT
        # =================================================

        submitted_otp = request.form.get(
            "otp",
            ""
        ).strip()


        if not re.fullmatch(r"[0-9]{6}", submitted_otp):

            return encryption_error(
                user_id,
                "Enter a valid 6-digit OTP.",
                400,
                "Encryption rejected: invalid OTP format."
            )


        # =================================================
        # 6. OTP VALIDATION
        # =================================================

        saved_otp = OTP.query.filter_by(
            user_id=user_id,
            otp_code=submitted_otp,
            is_used=False
        ).order_by(
            OTP.id.desc()
        ).first()


        if not saved_otp:

            return encryption_error(
                user_id,
                "Invalid OTP. Please request a new OTP.",
                400,
                "Encryption rejected: OTP invalid or already used."
            )


        # =================================================
        # 7. OTP EXPIRATION
        # =================================================

        if not saved_otp.expires_at:

            return encryption_error(
                user_id,
                "OTP expiry is invalid. Please request a new OTP.",
                400,
                "Encryption rejected: OTP has no expiry time."
            )


        expiry = saved_otp.expires_at

        if expiry.tzinfo is not None:

            now = datetime.now(expiry.tzinfo)

        else:

            now = datetime.utcnow()


        if now >= expiry:

            saved_otp.is_used = True

            db.session.commit()

            return encryption_error(
                user_id,
                "OTP expired. Please request a new OTP.",
                400,
                "Encryption rejected: OTP expired."
            )


        # =================================================
        # 8. READ FILE
        # =================================================

        file_data = uploaded_file.read()


        if not file_data:

            return encryption_error(
                user_id,
                "The selected file is empty.",
                400,
                "Encryption rejected: empty file."
            )


        # =================================================
        # 9. ENCRYPT
        # =================================================

        cipher = Fernet(
            generate_key(password)
        )

        encrypted_data = cipher.encrypt(file_data)


        # =================================================
        # 10. UNIQUE ENCRYPTED FILE NAME
        # =================================================

        encrypted_name = (
            f"{user_id}_{os.urandom(8).hex()}_"
            f"{original_name}.cipher"
        )


        encrypted_path = os.path.join(
            ENCRYPTED_FOLDER,
            encrypted_name
        )


        # Never overwrite an existing encrypted file

        with open(encrypted_path, "xb") as output_file:

            created_path = True

            output_file.write(encrypted_data)


        # =================================================
        # 11. SAVE DATABASE RECORD
        # =================================================

        new_file = File(
            user_id=user_id,
            original_filename=original_name,
            encrypted_filename=encrypted_name,
            file_size=len(file_data),
            file_type=uploaded_file.content_type,
            encryption_status="Encrypted"
        )


        db.session.add(new_file)

        saved_otp.is_used = True

        db.session.commit()


        # =================================================
        # 12. SUCCESS ACTIVITY LOG
        # =================================================

        create_activity_log(
            user_id=user_id,
            action="File Encrypted",
            description=(
                f"{original_name} encrypted successfully "
                f"from {device_label}"
            ),
            ip_address=request.remote_addr or "127.0.0.1"
        )


        # =================================================
        # 13. RESPONSE
        # =================================================

        return jsonify({

            "message": "File encrypted successfully",

            "file_id": new_file.id,

            "filename": encrypted_name,

            "device_type": device_type,

            "device_label": device_label

        }), 200


    # =====================================================
    # ERROR HANDLING
    # =====================================================

    except Exception as exc:

        db.session.rollback()

        logger.exception(
            "Encryption operation failed"
        )


        # Remove only the file created during this request

        if created_path and encrypted_path:

            try:

                if os.path.isfile(encrypted_path):

                    os.remove(encrypted_path)

            except OSError:

                logger.exception(
                    "Failed to clean up newly created encryption output"
                )


        log_encryption_failure(
            user_id,
            f"Encryption operation failed ({type(exc).__name__})."
        )


        return jsonify({

            "message": "Encryption failed. Please try again."

        }), 500
