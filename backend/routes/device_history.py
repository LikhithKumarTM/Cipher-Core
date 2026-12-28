
import logging
from datetime import timezone
from ipaddress import ip_address

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from models.log import ActivityLog

device_history_bp = Blueprint(
    "device_history",
    __name__
)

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

def get_device_information():
    ua = request.headers.get("User-Agent", "").lower()

    if "ipad" in ua:
        device = "iPad"
        os_name = "iPadOS"

    elif "iphone" in ua:
        device = "iPhone"
        os_name = "iOS"

    elif "android" in ua:
        device = (
            "Android Phone"
            if "mobile" in ua
            else "Android Tablet"
        )
        os_name = "Android"

    elif "windows" in ua:
        device = "Windows PC"
        os_name = "Windows 10/11"

    elif "macintosh" in ua:
        device = "Mac"
        os_name = "macOS"

    elif "linux" in ua:
        device = "Linux PC"
        os_name = "Linux"

    else:
        device = "Unknown Device"
        os_name = "Unknown OS"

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
        "device_name": device,
        "os": os_name,
        "operating_system": os_name,
        "browser": browser,
    }


# =========================================================
# IP ADDRESS
# =========================================================

def get_client_ip():
    return request.remote_addr or "Unknown IP"


# =========================================================
# LOCATION
# =========================================================

def get_location(ip):
    if not ip:
        return "Unavailable"

    try:
        parsed = ip_address(ip)

        if not parsed.is_global:
            return "Local network / unavailable"

    except ValueError:
        return "Unavailable"

    # No geolocation provider is currently configured.
    return "Unavailable"


# =========================================================
# DEVICE HISTORY API
# =========================================================

@device_history_bp.route("/", methods=["GET"])
@jwt_required()
def get_device_history():

    try:
        identity = get_jwt_identity()

        try:
            user_id = int(identity)
        except (TypeError, ValueError):
            return jsonify({
                "message": "Invalid user identity"
            }), 401

        latest = (
            ActivityLog.query
            .filter_by(user_id=user_id)
            .order_by(ActivityLog.created_at.desc())
            .first()
        )

        devices = []

        if latest:

            device_info = get_device_information()

            ip = (
                latest.ip_address
                if latest.ip_address
                else get_client_ip()
            )

            devices.append({
                "id": latest.id,
                "device": device_info["device"],
                "device_name": device_info["device_name"],
                "device_type": device_info["device"],
                "browser": device_info["browser"],
                "os": device_info["os"],
                "operating_system": device_info["operating_system"],
                "ip_address": ip,
                "location": get_location(ip),
                "last_active": serialize_timestamp(
                    latest.created_at
                ),
                "status": "Active",
            })

        return jsonify({
            "devices": devices,
            "total": len(devices),
        }), 200

    except Exception:
        logger.exception(
            "Failed to load device history"
        )

        return jsonify({
            "message": "Failed to load device history"
        }), 500
