
from datetime import datetime

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity,
    get_jwt,
)

from database.database import db
from models.user import User
from models.otp import OTP
from models.login_history import LoginHistory

from services.activity_logger import create_activity_log
from services.auth_service import hash_password, check_password
from services.location_service import get_ip_location
from services.otp_service import (
    create_and_send_otp,
    create_and_send_password_reset_otp,
)

from utils.validators import (
    is_valid_email,
    is_valid_phone,
    is_valid_password,
)

auth = Blueprint("auth", __name__)


# =========================================================
# HELPER FUNCTIONS
# =========================================================

def get_client_ip():
    return request.remote_addr or "Unavailable"


def get_login_location():
    try:
        return get_ip_location(get_client_ip()) or "Unavailable"
    except Exception:
        current_app.logger.exception("LOCATION LOOKUP FAILED")
        return "Unavailable"


def get_device_information():
    ua = request.headers.get("User-Agent", "").lower()

    if "edg/" in ua:
        browser = "Microsoft Edge"
    elif "opr/" in ua:
        browser = "Opera"
    elif "firefox/" in ua:
        browser = "Mozilla Firefox"
    elif "chrome/" in ua:
        browser = "Google Chrome"
    elif "safari/" in ua:
        browser = "Safari"
    else:
        browser = "Unknown Browser"

    if "windows" in ua:
        os_name = "Windows"
    elif "android" in ua:
        os_name = "Android"
    elif "iphone" in ua:
        os_name = "iOS"
    elif "ipad" in ua:
        os_name = "iPadOS"
    elif "macintosh" in ua or "mac os x" in ua:
        os_name = "macOS"
    elif "linux" in ua:
        os_name = "Linux"
    else:
        os_name = "Unknown OS"

    return browser, os_name


def log_activity(user_id, action, description, ip_address=None):
    try:
        create_activity_log(
            user_id=user_id,
            action=action,
            description=description,
            ip_address=ip_address or get_client_ip(),
        )
    except Exception:
        current_app.logger.exception(
            "Activity logging failed: %s", action
        )


def get_valid_reset_otp(user_id, otp_code):
    """Return the latest valid, unused password-reset OTP."""
    otp = (
        OTP.query.filter_by(
            user_id=user_id,
            otp_code=otp_code,
            is_used=False,
        )
        .order_by(OTP.id.desc())
        .first()
    )

    if not otp or not otp.expires_at:
        return None, "Invalid or expired OTP."

    if otp.expires_at <= datetime.utcnow():
        otp.is_used = True
        db.session.commit()
        return None, "OTP expired. Please request a new one."

    return otp, None


def get_authenticated_user():
    try:
        user_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return None

    return db.session.get(User, user_id)


# =========================================================
# REGISTER
# POST /api/auth/register
# =========================================================

@auth.route("/register", methods=["POST"])
def register():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"message": "JSON data is required."}), 400

        full_name = str(data.get("full_name") or "").strip()
        email = str(data.get("email") or "").strip().lower()
        phone = str(data.get("phone") or "").strip()
        password = data.get("password")

        if not full_name or not email or not phone or not password:
            return jsonify({"message": "All fields are required."}), 400

        if not isinstance(password, str):
            return jsonify({"message": "Invalid password."}), 400

        if len(full_name) < 2:
            return jsonify({"message": "Please enter a valid full name."}), 400

        if not is_valid_email(email):
            return jsonify({"message": "Invalid email address."}), 400

        if not is_valid_phone(phone):
            return jsonify({
                "message": "Enter a valid 10-digit Indian mobile number."
            }), 400

        if not is_valid_password(password):
            return jsonify({
                "message": (
                    "Password must contain at least 8 characters, "
                    "one letter and one number."
                )
            }), 400

        if User.query.filter_by(email=email).first():
            return jsonify({"message": "Email already exists."}), 400

        if User.query.filter_by(phone=phone).first():
            return jsonify({"message": "Phone number already exists."}), 400

        new_user = User(
            full_name=full_name,
            email=email,
            phone=phone,
            password_hash=hash_password(password),
            is_verified=False,
        )

        db.session.add(new_user)
        db.session.commit()

        # Send registration OTP.
        if not create_and_send_otp(new_user):
            # Only remove the account created by this request.
            try:
                user_to_remove = db.session.get(User, new_user.id)

                if user_to_remove and not user_to_remove.is_verified:
                    db.session.delete(user_to_remove)
                    db.session.commit()
            except Exception:
                db.session.rollback()
                current_app.logger.exception(
                    "REGISTRATION CLEANUP FAILED"
                )

            return jsonify({
                "message": "Unable to send registration OTP. Please try again."
            }), 500

        log_activity(
            user_id=new_user.id,
            action="Registration",
            description="New user registered. Registration OTP sent.",
        )

        return jsonify({
            "message": "Registration successful. OTP sent to your email.",
            "email": email,
        }), 201

    except Exception:
        db.session.rollback()
        current_app.logger.exception("REGISTER ERROR")
        return jsonify({
            "message": "Registration failed. Please try again."
        }), 500


# =========================================================
# LOGIN
# POST /api/auth/login
# =========================================================

@auth.route("/login", methods=["POST"])
def login():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"message": "JSON data is required."}), 400

        email = str(data.get("email") or "").strip().lower()
        password = data.get("password")

        if not email or not isinstance(password, str) or not password:
            return jsonify({
                "message": "Email and password are required."
            }), 400

        user = User.query.filter_by(email=email).first()

        if not user or not check_password(password, user.password_hash):
            return jsonify({
                "message": "Invalid email or password."
            }), 401

        if not user.is_verified:
            return jsonify({
                "message": "Please verify your account before logging in.",
                "verified": False,
            }), 403

        client_ip = get_client_ip()
        login_location = get_login_location()
        browser, os_name = get_device_information()

        login_record = LoginHistory(
            user_id=user.id,
            ip_address=client_ip,
            browser=browser,
            operating_system=os_name,
            login_time=datetime.utcnow(),
            login_location=login_location,
        )

        db.session.add(login_record)
        db.session.commit()

        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={
                "email": user.email,
                "login_session_id": login_record.id,
            },
        )

        log_activity(
            user_id=user.id,
            action="Login",
            description=f"User logged in successfully. Location: {login_location}",
            ip_address=client_ip,
        )

        return jsonify({
            "message": "Login successful.",
            "token": access_token,
            "user": {
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email,
                "phone": user.phone,
            },
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("LOGIN ERROR")
        return jsonify({
            "message": "Login failed. Please try again."
        }), 500


# =========================================================
# UPDATE PROFILE
# PUT /api/auth/profile
# =========================================================

@auth.route("/profile", methods=["PUT"])
@jwt_required()
def update_profile():
    try:
        user = get_authenticated_user()

        if not user:
            return jsonify({"message": "User not found."}), 404

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"message": "Invalid request data."}), 400

        full_name = data.get("name", data.get("full_name"))
        phone = data.get("phone")

        if full_name is not None:
            full_name = str(full_name).strip()

            if len(full_name) < 2:
                return jsonify({
                    "message": "Please enter a valid full name."
                }), 400

            user.full_name = full_name

        if phone is not None:
            phone = str(phone).strip()

            if not is_valid_phone(phone):
                return jsonify({
                    "message": "Enter a valid 10-digit Indian mobile number."
                }), 400

            existing_phone = User.query.filter(
                User.phone == phone,
                User.id != user.id,
            ).first()

            if existing_phone:
                return jsonify({
                    "message": "Phone number already exists."
                }), 400

            user.phone = phone

        db.session.commit()

        return jsonify({
            "message": "Profile updated successfully.",
            "user": {
                "id": user.id,
                "full_name": user.full_name,
                "name": user.full_name,
                "email": user.email,
                "phone": user.phone,
            },
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("PROFILE UPDATE ERROR")
        return jsonify({"message": "Failed to update profile."}), 500


# =========================================================
# FORGOT PASSWORD
# POST /api/auth/forgot-password
# =========================================================

@auth.route("/forgot-password", methods=["POST"])
def forgot_password():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"message": "JSON data is required."}), 400

        email = str(data.get("email") or "").strip().lower()

        if not email or not is_valid_email(email):
            return jsonify({
                "message": "Please enter a valid email address."
            }), 400

        user = User.query.filter_by(email=email).first()

        if user and not create_and_send_password_reset_otp(user):
            return jsonify({
                "message": "Unable to send OTP. Please try again."
            }), 500

        return jsonify({
            "message": (
                "If the account exists, a password recovery OTP has been sent."
            )
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("FORGOT PASSWORD ERROR")
        return jsonify({
            "message": "Unable to process the request."
        }), 500


# =========================================================
# VERIFY PASSWORD RESET OTP
# POST /api/auth/verify-reset-otp
# =========================================================

@auth.route("/verify-reset-otp", methods=["POST"])
def verify_reset_otp():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"message": "JSON data is required."}), 400

        email = str(data.get("email") or "").strip().lower()
        otp_code = str(data.get("otp") or "").strip()

        if not email or not otp_code:
            return jsonify({
                "message": "Email and OTP are required."
            }), 400

        user = User.query.filter_by(email=email).first()

        if not user:
            return jsonify({"message": "Invalid or expired OTP."}), 400

        otp, error = get_valid_reset_otp(user.id, otp_code)

        if error:
            return jsonify({"message": error}), 400

        return jsonify({
            "message": "OTP verified successfully."
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("VERIFY RESET OTP ERROR")
        return jsonify({
            "message": "Unable to verify OTP."
        }), 500


# =========================================================
# RESET PASSWORD
# POST /api/auth/reset-password
# =========================================================

@auth.route("/reset-password", methods=["POST"])
def reset_password():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"message": "JSON data is required."}), 400

        email = str(data.get("email") or "").strip().lower()
        otp_code = str(data.get("otp") or "").strip()
        new_password = data.get("new_password")
        confirm_password = data.get("confirm_password")

        if not email or not otp_code or not new_password or not confirm_password:
            return jsonify({"message": "All fields are required."}), 400

        if not isinstance(new_password, str) or not isinstance(
            confirm_password, str
        ):
            return jsonify({"message": "Invalid password."}), 400

        if new_password != confirm_password:
            return jsonify({"message": "Passwords do not match."}), 400

        if not is_valid_password(new_password):
            return jsonify({
                "message": (
                    "Password must contain at least 8 characters, "
                    "one letter and one number."
                )
            }), 400

        user = User.query.filter_by(email=email).first()

        if not user:
            return jsonify({"message": "Invalid or expired OTP."}), 400

        otp, error = get_valid_reset_otp(user.id, otp_code)

        if error:
            return jsonify({"message": error}), 400

        if check_password(new_password, user.password_hash):
            return jsonify({
                "message": "New password must differ from your current password."
            }), 400

        user.password_hash = hash_password(new_password)
        otp.is_used = True

        db.session.commit()

        log_activity(
            user_id=user.id,
            action="Password Reset",
            description="Password reset completed using email OTP.",
        )

        return jsonify({
            "message": "Password reset successfully. Please log in."
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("RESET PASSWORD ERROR")
        return jsonify({
            "message": "Failed to reset password."
        }), 500


# =========================================================
# CHANGE PASSWORD
# PUT /api/auth/change-password
# =========================================================

@auth.route("/change-password", methods=["PUT"])
@jwt_required()
def change_password():
    try:
        user = get_authenticated_user()

        if not user:
            return jsonify({"message": "User not found."}), 404

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"message": "Invalid request data."}), 400

        current_password = data.get("current_password")
        new_password = data.get("new_password")

        if not isinstance(current_password, str) or not isinstance(
            new_password, str
        ):
            return jsonify({
                "message": "Current and new passwords are required."
            }), 400

        if not check_password(current_password, user.password_hash):
            return jsonify({
                "message": "Current password is incorrect."
            }), 400

        if not is_valid_password(new_password):
            return jsonify({
                "message": (
                    "Password must contain at least 8 characters, "
                    "one letter and one number."
                )
            }), 400

        if check_password(new_password, user.password_hash):
            return jsonify({
                "message": (
                    "New password must differ from your current password."
                )
            }), 400

        user.password_hash = hash_password(new_password)
        db.session.commit()

        log_activity(
            user_id=user.id,
            action="Password Changed",
            description="CipherCore account password updated.",
        )

        return jsonify({
            "message": "Password changed successfully."
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("CHANGE PASSWORD ERROR")
        return jsonify({
            "message": "Failed to change password."
        }), 500


# =========================================================
# LOGOUT
# POST /api/auth/logout
# =========================================================

@auth.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    try:
        user = get_authenticated_user()

        if not user:
            return jsonify({
                "success": False,
                "message": "User not found."
            }), 404

        claims = get_jwt()
        session_id = claims.get("login_session_id")

        record = None

        if session_id is not None:
            record = LoginHistory.query.filter_by(
                id=session_id,
                user_id=user.id,
            ).first()

        # Fallback for older JWTs without a session ID.
        if record is None and session_id is None:
            record = (
                LoginHistory.query.filter_by(
                    user_id=user.id,
                    logout_time=None,
                )
                .order_by(LoginHistory.login_time.desc())
                .first()
            )

        if record is None:
            return jsonify({
                "success": False,
                "message": "No active login session was found."
            }), 404

        if record.logout_time is not None:
            return jsonify({
                "success": True,
                "message": "This session has already been logged out."
            }), 200

        client_ip = get_client_ip()
        logout_location = get_login_location()

        record.logout_time = datetime.utcnow()
        record.logout_location = logout_location

        db.session.commit()

        log_activity(
            user_id=user.id,
            action="Logout",
            description=f"User logged out successfully. Location: {logout_location}",
            ip_address=client_ip,
        )

        return jsonify({
            "success": True,
            "message": "Logout recorded.",
            "logout_location": logout_location,
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("LOGOUT TRACKING FAILED")
        return jsonify({
            "success": False,
            "message": "Logout tracking failed."
        }), 500
