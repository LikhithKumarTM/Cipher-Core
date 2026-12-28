import logging
import re
from datetime import timezone
from ipaddress import ip_address

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from models.log import ActivityLog
from models.file import File


dashboard = Blueprint("dashboard", __name__)
logger = logging.getLogger(__name__)


# =========================================================
# TIMESTAMP SERIALIZATION
# Assumes naive database timestamps are UTC.
# No existing database values are modified.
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
# ROBUST ACTIVITY STATUS DETECTION
# =========================================================
def get_activity_status(log):
    """
    Classifies security events using action, description,
    and optional status-like attributes.

    Supports failed encryption, failed decryption,
    OTP failures, authentication failures and more.
    """

    action = str(getattr(log, "action", "") or "").strip()
    description = str(
        getattr(log, "description", "") or ""
    ).strip()

    combined = f"{action} {description}".lower()

    # Optional attributes are safely accessed with getattr.
    raw_status = str(
        getattr(log, "status", "") or ""
    ).strip().lower()

    # -----------------------------------------------------
    # EXPLICIT BOOLEAN FAILURE
    # -----------------------------------------------------
    if getattr(log, "success", None) is False:
        return "failed"

    if getattr(log, "is_success", None) is False:
        return "failed"

    # -----------------------------------------------------
    # EXPLICIT STATUS
    # -----------------------------------------------------
    if raw_status in {
        "failed",
        "failure",
        "error",
        "rejected",
        "denied",
        "unsuccessful",
    }:
        return "failed"

    if raw_status in {
        "success",
        "successful",
        "completed",
        "verified",
    }:
        return "success"

    # -----------------------------------------------------
    # FAILURE DETECTION
    # -----------------------------------------------------
    failure_patterns = [
        r"\bfailed\b",
        r"\bfailure\b",
        r"\berror\b",
        r"\binvalid\b",
        r"\brejected\b",
        r"\bdenied\b",
        r"\bunsuccessful\b",
        r"\bincorrect\b",
        r"\bwrong password\b",
        r"\bwrong otp\b",
        r"\bverification failed\b",
        r"\bnot verified\b",
        r"\bunauthorized\b",
        r"\bblocked\b",
        r"\bexpired otp\b",
        r"\bincorrect otp\b",
    ]

    if any(
        re.search(pattern, combined, re.IGNORECASE)
        for pattern in failure_patterns
    ):
        return "failed"

    # -----------------------------------------------------
    # SUCCESS DETECTION
    # -----------------------------------------------------
    success_patterns = [
        r"\bsuccess\b",
        r"\bsuccessful\b",
        r"\bcompleted successfully\b",
        r"\bverified successfully\b",
        r"\bapproved\b",
    ]

    if any(
        re.search(pattern, combined, re.IGNORECASE)
        for pattern in success_patterns
    ):
        return "success"

    if getattr(log, "success", None) is True:
        return "success"

    if getattr(log, "is_success", None) is True:
        return "success"

    # -----------------------------------------------------
    # ACTION-BASED FALLBACK
    # -----------------------------------------------------
    action_lower = action.lower()

    # A completed operation can be identified by action.
    # Avoid treating generic login/OTP actions as successes.
    success_action_patterns = [
        "file encrypted",
        "file decrypted",
        "file downloaded",
        "encryption completed",
        "decryption completed",
        "login successful",
        "logout successful",
        "otp verified",
        "verification successful",
    ]

    if any(
        pattern in action_lower
        for pattern in success_action_patterns
    ):
        return "success"

    return "info"


# =========================================================
# DEVICE INFORMATION
# =========================================================
def get_device_information():
    ua = request.headers.get("User-Agent", "").lower()

    if "windows nt 10.0" in ua:
        os_name = "Windows 10/11"
    elif "android" in ua:
        os_name = "Android"
    elif "iphone" in ua:
        os_name = "iOS"
    elif "ipad" in ua:
        os_name = "iPadOS"
    elif "mac os x" in ua:
        os_name = "macOS"
    elif "linux" in ua:
        os_name = "Linux"
    else:
        os_name = "Unknown OS"

    if "ipad" in ua:
        device = "iPad"
    elif "iphone" in ua:
        device = "iPhone"
    elif "android" in ua:
        device = (
            "Android Phone"
            if "mobile" in ua
            else "Android Tablet"
        )
    elif "windows" in ua:
        device = "Windows PC"
    elif "macintosh" in ua:
        device = "Mac"
    elif "linux" in ua:
        device = "Linux PC"
    else:
        device = "Unknown Device"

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
# CLIENT IP
# =========================================================
def get_client_ip():
    # Only trust X-Forwarded-For when the application is
    # behind a correctly configured trusted reverse proxy.
    forwarded = request.headers.get("X-Forwarded-For")

    if forwarded:
        return forwarded.split(",")[0].strip()

    return request.remote_addr or "Unknown IP"


# =========================================================
# LOCATION
# =========================================================
def get_location(ip):
    """
    Returns a truthful fallback until a geolocation provider
    is configured. Does not guess the user's city.
    """

    if not ip:
        return "Unavailable"

    try:
        parsed = ip_address(ip)

        if (
            parsed.is_private
            or parsed.is_loopback
            or parsed.is_link_local
            or parsed.is_reserved
            or parsed.is_unspecified
        ):
            return "Local network / unavailable"

    except ValueError:
        return "Unavailable"

    # Public IP location requires a geolocation provider.
    return "Unavailable"


# =========================================================
# DASHBOARD HOME
# =========================================================
@dashboard.route("/", methods=["GET"])
@jwt_required()
def home():
    try:
        user_id = int(get_jwt_identity())

        files = File.query.filter_by(
            user_id=user_id
        ).all()

        total_files = len(files)

        encrypted = sum(
            1 for file in files
            if file.encryption_status == "Encrypted"
        )

        decrypted = sum(
            1 for file in files
            if file.encryption_status == "Decrypted"
        )

        percentage = (
            int((encrypted / total_files) * 100)
            if total_files
            else 0
        )

        recent_logs = (
            ActivityLog.query
            .filter_by(user_id=user_id)
            .order_by(ActivityLog.created_at.desc())
            .limit(5)
            .all()
        )

        activities = [
            {
                "id": log.id,
                "action": log.action,
                "description": log.description,
                "created_at": serialize_timestamp(
                    log.created_at
                ),
            }
            for log in recent_logs
        ]

        return jsonify({
            "stats": {
                "files": total_files,
                "encrypted": encrypted,
                "decrypted": decrypted,
                "devices": 1,
            },
            "encryption": {
                "percentage": percentage,
                "encrypted_files": encrypted,
                "vault_files": total_files,
                "security_score": (
                    "Excellent" if percentage == 100 else "Good"
                ),
            },
            "activities": activities,
        }), 200

    except Exception:
        logger.exception("Dashboard request failed")

        return jsonify({
            "message": "Dashboard failed"
        }), 500


# =========================================================
# SECURITY ACTIVITY LOGS
# =========================================================
@dashboard.route("/logs", methods=["GET"])
@jwt_required()
def get_logs():
    try:
        user_id = int(get_jwt_identity())

        logs = (
            ActivityLog.query
            .filter_by(user_id=user_id)
            .order_by(ActivityLog.created_at.desc())
            .all()
        )

        device = get_device_information()
        current_ip = get_client_ip()

        result = []

        for log in logs:
            action = log.action or ""
            description = log.description or ""

            # FIX: Detect status from multiple fields.
            status = get_activity_status(log)

            ip = log.ip_address or current_ip

            result.append({
                "id": log.id,
                "action": action,
                "description": description,

                # Normalized status
                "status": status,

                # Boolean compatibility
                "success": (
                    True if status == "success"
                    else False if status == "failed"
                    else None
                ),

                "device": device["device"],
                "device_name": device["device"],
                "browser": device["browser"],
                "os": device["os"],
                "operating_system": device["os"],

                "ip_address": ip,
                "location": get_location(ip),

                "created_at": serialize_timestamp(
                    log.created_at
                ),
            })

        return jsonify({
            "logs": result,
            "total": len(result),
        }), 200

    except Exception:
        logger.exception("Failed to load security logs")

        return jsonify({
            "message": "Failed to load logs"
        }), 500


# =========================================================
# DEVICE HISTORY
# =========================================================
@dashboard.route("/devices", methods=["GET"])
@jwt_required()
def get_devices():
    try:
        user_id = int(get_jwt_identity())

        latest = (
            ActivityLog.query
            .filter_by(user_id=user_id)
            .order_by(ActivityLog.created_at.desc())
            .first()
        )

        devices = []

        if latest:
            device = get_device_information()
            ip = latest.ip_address or get_client_ip()

            devices.append({
                "id": 1,
                "device": device["device"],
                "device_name": device["device"],
                "browser": device["browser"],
                "os": device["os"],
                "operating_system": device["os"],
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
        logger.exception("Failed to load device history")

        return jsonify({
            "message": "Failed to load devices"
        }), 500