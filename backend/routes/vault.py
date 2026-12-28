
import os
import secrets
from datetime import datetime, timedelta

from flask import Blueprint, jsonify, request, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity

from database.database import db
from models.file import File


vault = Blueprint("vault", __name__)

RETENTION_DAYS = 30
SHARE_DAYS_DEFAULT = 7
ALLOWED_SHARE_DAYS = {1, 7, 30}

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENCRYPTED_DIR = os.path.join(BASE_DIR, "encrypted")


# =========================================================
# HELPERS
# =========================================================

def utc_now():
    return datetime.utcnow()


def get_user_id():
    return int(get_jwt_identity())


def get_file_path(record):
    return os.path.join(ENCRYPTED_DIR, record.encrypted_filename)


def initialize_retention(record):
    now = utc_now()

    if record.last_accessed_at is None:
        record.last_accessed_at = record.uploaded_at or now

    if record.expires_at is None:
        record.expires_at = (
            record.last_accessed_at + timedelta(days=RETENTION_DAYS)
        )


def renew_retention(record):
    now = utc_now()
    record.last_accessed_at = now
    record.expires_at = now + timedelta(days=RETENTION_DAYS)


def is_expired(record):
    initialize_retention(record)
    return record.expires_at <= utc_now()


def remaining_seconds(record):
    initialize_retention(record)

    seconds = (record.expires_at - utc_now()).total_seconds()
    return max(0, int(seconds))


def format_retention(record):
    seconds = remaining_seconds(record)

    days = seconds // 86400
    hours = (seconds % 86400) // 3600
    minutes = (seconds % 3600) // 60

    return {
        "remaining_seconds": seconds,
        "remaining_days": days,
        "remaining_hours": hours,
        "remaining_minutes": minutes,
    }


def file_to_json(record):
    initialize_retention(record)
    retention = format_retention(record)

    return {
        "id": record.id,
        "original_filename": record.original_filename,
        "encrypted_filename": record.encrypted_filename,
        "file_size": record.file_size,
        "file_type": record.file_type,
        "encryption_status": record.encryption_status,

        "uploaded_at": (
            record.uploaded_at.isoformat()
            if record.uploaded_at else None
        ),

        "last_accessed_at": (
            record.last_accessed_at.isoformat()
            if record.last_accessed_at else None
        ),

        "expires_at": (
            record.expires_at.isoformat()
            if record.expires_at else None
        ),

        "share_token": record.share_token,

        "share_expires_at": (
            record.share_expires_at.isoformat()
            if record.share_expires_at else None
        ),

        "remaining_seconds": retention["remaining_seconds"],
        "remaining_days": retention["remaining_days"],
        "remaining_hours": retention["remaining_hours"],
        "remaining_minutes": retention["remaining_minutes"],

        "expired": is_expired(record),
    }


def delete_record_and_file(record):
    path = get_file_path(record)

    if os.path.isfile(path):
        try:
            os.remove(path)
        except OSError:
            raise RuntimeError(
                "Unable to delete encrypted file from storage."
            )

    db.session.delete(record)


def get_owned_record(file_id, user_id):
    return File.query.filter_by(
        id=file_id,
        user_id=user_id
    ).first()


def cleanup_expired_files(user_id=None):
    """
    Deletes expired encrypted files and their database records.

    If user_id is supplied, cleanup is limited to that user.
    """

    query = File.query

    if user_id is not None:
        query = query.filter_by(user_id=user_id)

    records = query.all()
    deleted_count = 0

    for record in records:
        initialize_retention(record)

        if is_expired(record):
            delete_record_and_file(record)
            deleted_count += 1

    return deleted_count


def validate_share_record(token):
    record = File.query.filter_by(
        share_token=token
    ).first()

    if not record:
        return None, "Invalid share link.", 404

    if not record.share_expires_at:
        return None, "Share link is invalid.", 404

    if record.share_expires_at <= utc_now():
        return None, "Share link has expired.", 410

    if is_expired(record):
        return None, "Vault file has expired.", 410

    path = get_file_path(record)

    if not os.path.isfile(path):
        return None, "Shared file is unavailable.", 404

    return record, None, 200


# =========================================================
# LIST VAULT FILES
# GET /api/vault/files
# =========================================================

@vault.route("/files", methods=["GET"])
@jwt_required()
def list_vault_files():
    try:
        user_id = get_user_id()

        cleanup_expired_files(user_id)

        records = File.query.filter_by(
            user_id=user_id
        ).order_by(File.uploaded_at.desc()).all()

        results = []

        for record in records:
            initialize_retention(record)
            results.append(file_to_json(record))

        db.session.commit()

        return jsonify({
            "success": True,
            "files": results
        }), 200

    except Exception as e:
        db.session.rollback()

        print("VAULT LIST ERROR:", str(e))

        return jsonify({
            "success": False,
            "message": "Unable to load Vault files."
        }), 500


# =========================================================
# DELETE VAULT FILE
# DELETE /api/vault/delete/<file_id>
# =========================================================

@vault.route("/delete/<int:file_id>", methods=["DELETE"])
@jwt_required()
def delete_vault_file(file_id):
    try:
        user_id = get_user_id()

        record = get_owned_record(file_id, user_id)

        if not record:
            return jsonify({
                "success": False,
                "message": "File not found."
            }), 404

        delete_record_and_file(record)

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Vault file deleted successfully."
        }), 200

    except Exception as e:
        db.session.rollback()

        print("VAULT DELETE ERROR:", str(e))

        return jsonify({
            "success": False,
            "message": "Unable to delete Vault file."
        }), 500


# =========================================================
# DOWNLOAD ENCRYPTED FILE
# GET /api/vault/download/<file_id>
# =========================================================

@vault.route("/download/<int:file_id>", methods=["GET"])
@jwt_required()
def download_vault_file(file_id):
    try:
        user_id = get_user_id()

        record = get_owned_record(file_id, user_id)

        if not record:
            return jsonify({
                "success": False,
                "message": "File not found."
            }), 404

        if is_expired(record):
            delete_record_and_file(record)
            db.session.commit()

            return jsonify({
                "success": False,
                "message": "Vault retention has expired."
            }), 410

        path = get_file_path(record)

        if not os.path.isfile(path):
            return jsonify({
                "success": False,
                "message": "Encrypted file is missing."
            }), 404

        # Successful use resets the inactivity timer.
        renew_retention(record)
        db.session.commit()

        return send_file(
            path,
            as_attachment=True,
            download_name=record.encrypted_filename
        )

    except Exception as e:
        db.session.rollback()

        print("VAULT DOWNLOAD ERROR:", str(e))

        return jsonify({
            "success": False,
            "message": "Unable to download encrypted file."
        }), 500


# =========================================================
# CREATE SHARE LINK
# POST /api/vault/share/<file_id>
# =========================================================

@vault.route("/share/<int:file_id>", methods=["POST"])
@jwt_required()
def create_share_link(file_id):
    try:
        user_id = get_user_id()

        record = get_owned_record(file_id, user_id)

        if not record:
            return jsonify({
                "success": False,
                "message": "File not found."
            }), 404

        if is_expired(record):
            delete_record_and_file(record)
            db.session.commit()

            return jsonify({
                "success": False,
                "message": "Vault retention has expired."
            }), 410

        path = get_file_path(record)

        if not os.path.isfile(path):
            return jsonify({
                "success": False,
                "message": "Encrypted file is missing."
            }), 404

        body = request.get_json(silent=True) or {}
        try:
            requested_days = int(body.get("expires_in_days", SHARE_DAYS_DEFAULT))
        except (TypeError, ValueError):
            requested_days = SHARE_DAYS_DEFAULT

        if requested_days not in ALLOWED_SHARE_DAYS:
            return jsonify({
                "success": False,
                "message": "Link duration must be 1, 7, or 30 days."
            }), 400

        token = secrets.token_urlsafe(32)

        record.share_token = token
        record.share_expires_at = utc_now() + timedelta(
            days=requested_days
        )

        db.session.commit()

        frontend_url = request.headers.get(
            "X-Frontend-URL",
            "http://localhost:5173"
        ).rstrip("/")

        share_url = frontend_url + "/shared/" + token

        return jsonify({
            "success": True,
            "message": "Share link created successfully.",
            "share_token": token,
            "share_url": share_url,
            "share_expires_at": record.share_expires_at.isoformat()
        }), 200

    except Exception as e:
        db.session.rollback()

        print("VAULT SHARE ERROR:", str(e))

        return jsonify({
            "success": False,
            "message": "Unable to create share link."
        }), 500


# =========================================================
# VALIDATE SHARE LINK
# GET /api/vault/shared/<token>
# =========================================================

@vault.route("/shared/<token>", methods=["GET"])
def validate_share_link(token):
    try:
        record, error, status = validate_share_record(token)

        if error:
            return jsonify({
                "success": False,
                "message": error
            }), status

        return jsonify({
            "success": True,
            "filename": record.original_filename,
            "file_id": record.id,
            "message": "Share link is valid."
        }), 200

    except Exception as e:
        print("SHARE VALIDATION ERROR:", str(e))

        return jsonify({
            "success": False,
            "message": "Unable to validate share link."
        }), 500


# =========================================================
# DOWNLOAD SHARED ENCRYPTED FILE
# GET /api/vault/shared/<token>/download
# =========================================================

@vault.route("/shared/<token>/download", methods=["GET"])
def download_shared_file(token):
    try:
        record, error, status = validate_share_record(token)

        if error:
            return jsonify({
                "success": False,
                "message": error
            }), status

        path = get_file_path(record)

        if not os.path.isfile(path):
            return jsonify({
                "success": False,
                "message": "Encrypted file is missing."
            }), 404

        # Successful shared access resets inactivity retention.
        renew_retention(record)
        db.session.commit()

        return send_file(
            path,
            as_attachment=True,
            download_name=record.encrypted_filename
        )

    except Exception as e:
        db.session.rollback()

        print("SHARED DOWNLOAD ERROR:", str(e))

        return jsonify({
            "success": False,
            "message": "Unable to download shared file."
        }), 500


# =========================================================
# REVOKE SHARE LINK
# POST /api/vault/revoke-share/<file_id>
# =========================================================

@vault.route("/revoke-share/<int:file_id>", methods=["POST"])
@jwt_required()
def revoke_share_link(file_id):
    try:
        user_id = get_user_id()

        record = get_owned_record(file_id, user_id)

        if not record:
            return jsonify({
                "success": False,
                "message": "File not found."
            }), 404

        record.share_token = None
        record.share_expires_at = None

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Share link revoked."
        }), 200

    except Exception as e:
        db.session.rollback()

        print("REVOKE SHARE ERROR:", str(e))

        return jsonify({
            "success": False,
            "message": "Unable to revoke share link."
        }), 500


# =========================================================
# CLEANUP EXPIRED FILES
# POST /api/vault/cleanup
# =========================================================
# Admin/system-triggered cleanup endpoint.
# Only the authenticated user's expired files are processed.
# This is NOT a manual retention-renew button.

@vault.route("/cleanup", methods=["POST"])
@jwt_required()
def cleanup_vault():
    try:
        user_id = get_user_id()

        deleted_count = cleanup_expired_files(user_id)

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Expired Vault files cleanup completed.",
            "deleted_count": deleted_count
        }), 200

    except Exception as e:
        db.session.rollback()

        print("VAULT CLEANUP ERROR:", str(e))

        return jsonify({
            "success": False,
            "message": "Unable to clean up expired files."
        }), 500
