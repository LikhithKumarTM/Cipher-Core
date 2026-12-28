
import logging
from datetime import timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from models.login_history import LoginHistory

login_history = Blueprint("login_history", __name__)
logger = logging.getLogger(__name__)


# =========================================================
# TIMESTAMP SERIALIZATION
# =========================================================

def serialize_timestamp(value):
    if value is None:
        return None

    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    else:
        value = value.astimezone(timezone.utc)

    return value.isoformat().replace("+00:00", "Z")


# =========================================================
# DEVICE INFORMATION
# =========================================================

def get_device_information(user_agent=None):
    ua = (
        user_agent or request.headers.get("User-Agent", "")
    ).lower()

    if "windows nt" in ua:
        os_name, device = "Windows", "Windows PC"
    elif "android" in ua:
        os_name = "Android"
        device = "Android Phone" if "mobile" in ua else "Android Tablet"
    elif "iphone" in ua:
        os_name, device = "iOS", "iPhone"
    elif "ipad" in ua:
        os_name, device = "iPadOS", "iPad"
    elif "mac os x" in ua or "macintosh" in ua:
        os_name, device = "macOS", "Mac"
    elif "linux" in ua:
        os_name, device = "Linux", "Linux PC"
    else:
        os_name, device = "Unknown OS", "Unknown Device"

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

    return {
        "device": device,
        "os": os_name,
        "browser": browser,
    }


# =========================================================
# GET LOGIN HISTORY
# GET /api/login-history/
# =========================================================

@login_history.route("/", methods=["GET"])
@jwt_required()
def get_login_history():
    try:
        # Get authenticated user ID
        identity = get_jwt_identity()

        try:
            user_id = int(identity)
        except (TypeError, ValueError):
            return jsonify({
                "success": False,
                "message": "Invalid authentication token."
            }), 401

        # Fetch only this user's login records
        records = (
            LoginHistory.query
            .filter_by(user_id=user_id)
            .order_by(LoginHistory.login_time.desc())
            .all()
        )

        history = []

        for record in records:

            # Use saved IP and location data.
            login_location = (
                getattr(record, "login_location", None)
                or "Location unavailable"
            )

            logout_location = getattr(
                record, "logout_location", None
            )

            if record.logout_time is None:
                logout_location = "Still active"
            elif not logout_location:
                logout_location = "Location unavailable"

            # Use the device and browser saved for this session.
            browser = (
                getattr(record, "browser", None)
                or "Unknown Browser"
            )

            operating_system = (
                getattr(record, "operating_system", None)
                or "Unknown OS"
            )

            # Do not substitute the current request's device
            # information for historical sessions.
            device = (
                "Windows PC" if operating_system == "Windows"
                else "Android Device" if operating_system == "Android"
                else "iPhone" if operating_system == "iOS"
                else "iPad" if operating_system == "iPadOS"
                else "Mac" if operating_system == "macOS"
                else "Linux PC" if operating_system == "Linux"
                else "Unknown Device"
            )

            status = (
                "Active"
                if record.logout_time is None
                else "Logged out"
            )

            history.append({
                "id": record.id,
                "user_id": record.user_id,

                "login_time": serialize_timestamp(
                    record.login_time
                ),

                "logout_time": serialize_timestamp(
                    record.logout_time
                ),

                "login_location": login_location,
                "logout_location": logout_location,
                "location": login_location,

                "device": device,
                "device_name": device,

                "browser": browser,
                "os": operating_system,
                "operating_system": operating_system,

                "ip_address": (
                    record.ip_address or "Unknown IP"
                ),

                "status": status,
                "session_active": record.logout_time is None,
            })

        return jsonify({
            "success": True,
            "history": history,
            "records": history,
            "data": history,
            "total": len(history),
        }), 200

    except Exception:
        logger.exception("Failed to load login history")

        return jsonify({
            "success": False,
            "message": "Failed to load login history."
        }), 500
