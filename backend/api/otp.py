
import secrets
import logging
import smtplib
from datetime import datetime, timedelta

from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from database.database import db
from models.user import User
from models.otp import OTP
from services.email_service import send_email


otp = Blueprint("otp", __name__)
logger = logging.getLogger(__name__)

OTP_EXPIRY_MINUTES = 5


# =========================================================
# HELPER: STANDARDIZE EMAIL
# =========================================================
def normalize_email(value):
    if not isinstance(value, str):
        return ""
    return value.strip().lower()


# =========================================================
# HELPER: GENERATE SECURE SIX-DIGIT OTP
# =========================================================
def generate_otp():
    return str(secrets.randbelow(900000) + 100000)


# =========================================================
# HELPER: FIND A VALID OTP
# =========================================================
def find_valid_otp(user_id, code):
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
        return None, "Invalid OTP."

    if datetime.utcnow() > saved_otp.expires_at:
        saved_otp.is_used = True
        db.session.commit()
        return None, "OTP expired. Please request a new OTP."

    return saved_otp, None


# =========================================================
# HELPER: STANDARD EMAIL-SENDING ERROR RESPONSE
# =========================================================
def email_error_message(error):
    error_text = str(error).lower()

    if (
        "5.4.5" in error_text
        or "daily user sending limit exceeded" in error_text
        or "sending limit" in error_text
    ):
        return (
            "Gmail's daily email sending limit has been reached. "
            "Please try again later or configure another authorized "
            "email provider."
        )

    if (
        "authentication" in error_text
        or "username and password not accepted" in error_text
        or "5.7.8" in error_text
    ):
        return (
            "Email authentication failed. Check your SMTP settings "
            "and email app password."
        )

    return (
        "Unable to send the OTP email. Check your email configuration "
        "and try again later."
    )


# =========================================================
# SEND OTP: REGISTRATION / FORGOT PASSWORD / ENCRYPTION
# POST /api/otp/send
# POST /api/otp/forgot-password
# =========================================================
@otp.route("/send", methods=["POST"])
@otp.route("/forgot-password", methods=["POST"])
def send_otp():
    try:
        data = request.get_json(silent=True) or {}
        email = normalize_email(data.get("email"))

        if not email or "@" not in email:
            return jsonify({
                "success": False,
                "message": "A valid email address is required."
            }), 400

        user = User.query.filter_by(email=email).first()

        if not user:
            return jsonify({
                "success": False,
                "message": "Email is not registered."
            }), 404

        code = generate_otp()

        # Invalidate previous unused OTPs.
        OTP.query.filter_by(
            user_id=user.id,
            is_used=False
        ).update(
            {"is_used": True},
            synchronize_session=False
        )

        new_otp = OTP(
            user_id=user.id,
            otp_code=code,
            expires_at=datetime.utcnow()
            + timedelta(minutes=OTP_EXPIRY_MINUTES),
            is_used=False
        )

        db.session.add(new_otp)
        db.session.commit()

        subject = "CipherCore Verification OTP"

        body = f"""Hello {user.full_name},

Your CipherCore verification OTP is:

{code}

This OTP expires in {OTP_EXPIRY_MINUTES} minutes.

Do not share this code with anyone.

Regards,
CipherCore Security Team
"""

        # Send email after the OTP has been saved.
        try:
            send_email(user.email, subject, body)

        except Exception as email_exception:
            logger.error(
                "OTP email delivery failed: %s",
                email_exception
            )

            # Invalidate this OTP because the email was not sent.
            try:
                new_otp.is_used = True
                db.session.commit()
            except SQLAlchemyError:
                db.session.rollback()
                logger.exception(
                    "Could not invalidate OTP after email failure."
                )

            return jsonify({
                "success": False,
                "message": email_error_message(email_exception)
            }), 502

        return jsonify({
            "success": True,
            "message": (
                "OTP sent successfully to your registered email."
            )
        }), 200

    except SQLAlchemyError:
        db.session.rollback()
        logger.exception("Database error while sending OTP.")

        return jsonify({
            "success": False,
            "message": "A database error occurred while requesting OTP."
        }), 500

    except Exception:
        db.session.rollback()
        logger.exception("Unexpected error while sending OTP.")

        return jsonify({
            "success": False,
            "message": "Failed to send OTP. Please try again later."
        }), 500


# =========================================================
# CHECK OTP: ENCRYPTION PAGE
# POST /api/otp/check
#
# Checks OTP without consuming it.
# The encryption endpoint must validate it again.
# =========================================================
@otp.route("/check", methods=["POST"])
def check_otp():
    try:
        data = request.get_json(silent=True) or {}

        email = normalize_email(data.get("email"))
        code = str(data.get("otp", "")).strip()

        if not email:
            return jsonify({
                "success": False,
                "message": "Email is required.",
                "verified": False
            }), 400

        if not code.isdigit() or len(code) != 6:
            return jsonify({
                "success": False,
                "message": "Enter a valid six-digit OTP.",
                "verified": False
            }), 400

        user = User.query.filter_by(email=email).first()

        if not user:
            return jsonify({
                "success": False,
                "message": "User not found.",
                "verified": False
            }), 404

        saved_otp, error_message = find_valid_otp(user.id, code)

        if not saved_otp:
            return jsonify({
                "success": False,
                "message": error_message,
                "verified": False
            }), 400

        # Do not consume the OTP here.
        # The encryption endpoint must validate it independently.
        return jsonify({
            "success": True,
            "message": "OTP verified successfully.",
            "verified": True
        }), 200

    except SQLAlchemyError:
        db.session.rollback()
        logger.exception("Database error while checking OTP.")

        return jsonify({
            "success": False,
            "message": "Database error during OTP verification.",
            "verified": False
        }), 500

    except Exception:
        db.session.rollback()
        logger.exception("Unexpected error while checking OTP.")

        return jsonify({
            "success": False,
            "message": "OTP verification check failed.",
            "verified": False
        }), 500


# =========================================================
# VERIFY OTP: REGISTRATION / FORGOT PASSWORD
# POST /api/otp/verify
# POST /api/otp/verify-forgot
# =========================================================
@otp.route("/verify", methods=["POST"])
@otp.route("/verify-forgot", methods=["POST"])
def verify_otp():
    try:
        data = request.get_json(silent=True) or {}

        email = normalize_email(data.get("email"))
        code = str(data.get("otp", "")).strip()

        if not email or not code:
            return jsonify({
                "success": False,
                "message": "Email and OTP are required.",
                "verified": False
            }), 400

        if not code.isdigit() or len(code) != 6:
            return jsonify({
                "success": False,
                "message": "Enter a valid six-digit OTP.",
                "verified": False
            }), 400

        user = User.query.filter_by(email=email).first()

        if not user:
            return jsonify({
                "success": False,
                "message": "User not found.",
                "verified": False
            }), 404

        saved_otp, error_message = find_valid_otp(user.id, code)

        if not saved_otp:
            return jsonify({
                "success": False,
                "message": error_message,
                "verified": False
            }), 400

        # Consume the OTP to prevent reuse.
        saved_otp.is_used = True

        # Preserve existing account-verification behavior.
        user.is_verified = True

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "OTP verified successfully.",
            "verified": True
        }), 200

    except SQLAlchemyError:
        db.session.rollback()
        logger.exception("Database error during OTP verification.")

        return jsonify({
            "success": False,
            "message": "Database error during OTP verification.",
            "verified": False
        }), 500

    except Exception:
        db.session.rollback()
        logger.exception("Unexpected error during OTP verification.")

        return jsonify({
            "success": False,
            "message": "OTP verification failed.",
            "verified": False
        }), 500
