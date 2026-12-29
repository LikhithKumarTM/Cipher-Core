
import logging
from datetime import datetime, timedelta

from database.database import db
from models.otp import OTP

from utils.otp_generator import generate_otp
from services.email_service import send_email

logger = logging.getLogger(__name__)


def create_and_send_otp(user):
    """Send an OTP for new account registration."""

    otp_code = generate_otp()

    subject = "CipherCore OTP Verification"

    body = f"""
Welcome to CipherCore

Your OTP is:

{otp_code}

It is valid for 5 minutes.

Do not share this OTP with anyone.
"""

    try:
        send_email(user.email, subject, body)

        otp_record = OTP(
            user_id=user.id,
            otp_code=otp_code,
            expires_at=datetime.utcnow() + timedelta(minutes=5),
            is_used=False
        )

        db.session.add(otp_record)
        db.session.commit()

        logger.info("Registration OTP processed successfully.")
        return True

    except Exception:
        db.session.rollback()
        logger.exception("Registration OTP sending failed.")
        return False


def create_and_send_password_reset_otp(user):
    """Send a new OTP for password recovery."""

    otp_code = generate_otp()

    subject = "CipherCore Password Reset OTP"

    body = f"""
Hello {user.full_name},

Your CipherCore password reset OTP is:

{otp_code}

This OTP is valid for 5 minutes.

Do not share this code with anyone.
If you did not request a password reset, ignore this email.
"""

    try:
        send_email(user.email, subject, body)

        OTP.query.filter_by(
            user_id=user.id,
            is_used=False
        ).update({"is_used": True})

        otp_record = OTP(
            user_id=user.id,
            otp_code=otp_code,
            expires_at=datetime.utcnow() + timedelta(minutes=5),
            is_used=False
        )

        db.session.add(otp_record)
        db.session.commit()

        logger.info("Password reset OTP processed successfully.")
        return True

    except Exception:
        db.session.rollback()
        logger.exception("Password reset OTP sending failed.")
        return False
