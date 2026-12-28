from flask import Blueprint, jsonify

admin = Blueprint("admin", __name__)


@admin.route("/", methods=["GET"])
def admin_home():
    return jsonify({
        "message": "CipherCore Admin API",
        "status": "active"
    })


@admin.route("/users", methods=["GET"])
def admin_users():
    return jsonify({
        "message": "Admin users API is working"
    })


@admin.route("/system-status", methods=["GET"])
def system_status():
    return jsonify({
        "project": "CipherCore",
        "backend": "Running",
        "database": "Connected",
        "status": "Operational"
    })