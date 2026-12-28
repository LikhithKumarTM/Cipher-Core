
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.security import check_password_hash, generate_password_hash

from database.database import db
from models.user import User
from services.activity_logger import create_activity_log

settings = Blueprint("settings", __name__)


# ==========================================
# UPDATE PROFILE
# ==========================================
@settings.route("/profile", methods=["PUT"])
@jwt_required()
def update_profile():
    try:
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)

        if not user:
            return jsonify({
                "message": "User not found"
            }), 404

        data = request.get_json(silent=True) or {}

        full_name = data.get("full_name", data.get("fullName"))
        phone_number = data.get("phone_number", data.get("phoneNumber"))

        if full_name is None and phone_number is None:
            return jsonify({
                "message": "No profile changes provided"
            }), 400

        # Update only fields supplied by the frontend.
        if full_name is not None:
            full_name = str(full_name).strip()

            if not full_name:
                return jsonify({
                    "message": "Full name cannot be empty"
                }), 400

            if len(full_name) > 150:
                return jsonify({
                    "message": "Full name is too long"
                }), 400

            # Confirm that this field exists on your User model.
            if not hasattr(user, "full_name"):
                return jsonify({
                    "message": "User model does not contain full_name"
                }), 500

            user.full_name = full_name

        if phone_number is not None:
            phone_number = str(phone_number).strip()

            if len(phone_number) > 30:
                return jsonify({
                    "message": "Phone number is too long"
                }), 400

            if not hasattr(user, "phone_number"):
                return jsonify({
                    "message": "User model does not contain phone_number"
                }), 500

            user.phone_number = phone_number

        db.session.commit()

        create_activity_log(
            user_id=user_id,
            action="Profile Updated",
            description="Account profile information updated successfully",
            ip_address=request.remote_addr
        )

        return jsonify({
            "message": "Profile updated successfully",
            "user": {
                "full_name": getattr(user, "full_name", ""),
                "email": getattr(user, "email", ""),
                "phone_number": getattr(user, "phone_number", "")
            }
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "message": "Failed to update profile"
        }), 500


# ==========================================
# CHANGE PASSWORD
# ==========================================
@settings.route("/change-password", methods=["PUT"])
@jwt_required()
def change_password():
    try:
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)

        if not user:
            return jsonify({
                "message": "User not found"
            }), 404

        data = request.get_json(silent=True) or {}

        current_password = data.get("currentPassword")
        new_password = data.get("newPassword")

        if not current_password or not new_password:
            return jsonify({
                "message": "Both passwords are required"
            }), 400

        if not check_password_hash(user.password, current_password):
            return jsonify({
                "message": "Current password is incorrect"
            }), 401

        if len(new_password) < 8:
            return jsonify({
                "message": "New password must contain at least 8 characters"
            }), 400

        user.password = generate_password_hash(new_password)
        db.session.commit()

        create_activity_log(
            user_id=user_id,
            action="Password Changed",
            description="Account password updated successfully",
            ip_address=request.remote_addr
        )

        return jsonify({
            "message": "Password changed successfully"
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "message": "Failed to change password"
        }), 500