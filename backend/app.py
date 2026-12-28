
import logging
import os

from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager

# =========================================================
# CONFIGURATION AND DATABASE
# =========================================================

from config import Config
from database.database import db

# =========================================================
# API BLUEPRINTS
# =========================================================

from api.decrypt import decrypt
from api.encrypt import encrypt
from api.otp import otp

# =========================================================
# ROUTES
# =========================================================

from routes.auth import auth
from routes.vault import vault
from routes.dashboard import dashboard
from routes.login_history import login_history
from routes.device_history import device_history_bp
from routes.usb import usb

# =========================================================
# MODELS
# Import all models before db.create_all()
# =========================================================

from models.user import User
from models.otp import OTP
from models.file import File
from models.vault import Vault
from models.log import ActivityLog
from models.notification import Notification
from models.login_history import LoginHistory
from models.usage_session import UsageSession

# =========================================================
# LOGGING
# =========================================================

logging.basicConfig(level=logging.INFO)

logger = logging.getLogger("ciphercore")

# =========================================================
# CREATE APPLICATION
# =========================================================

app = Flask(__name__)
app.config.from_object(Config)

# Ensure persistent JWT secret is configured
if not app.config.get("JWT_SECRET_KEY"):
    raise RuntimeError(
        "JWT_SECRET_KEY must be configured in your Config."
    )

app.config["JWT_ACCESS_TOKEN_EXPIRES"] = 60 * 60 * 4

# =========================================================
# CORS CONFIGURATION
# =========================================================

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://ciphercore-security-suite.vercel.app",
]

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": ALLOWED_ORIGINS,
            "methods": [
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "OPTIONS",
            ],
            "allow_headers": [
                "Content-Type",
                "Authorization",
            ],
            "expose_headers": [
                "Content-Disposition",
            ],
        }
    },
    supports_credentials=False,
    always_send=True,
)

logger.info("CORS configured for origins: %s", ALLOWED_ORIGINS)

# =========================================================
# DATABASE INITIALIZATION
# =========================================================

db.init_app(app)

# =========================================================
# JWT INITIALIZATION
# =========================================================

jwt = JWTManager(app)

# =========================================================
# REGISTER BLUEPRINTS
# =========================================================

app.register_blueprint(auth, url_prefix="/api/auth")
app.register_blueprint(otp, url_prefix="/api/otp")
app.register_blueprint(vault, url_prefix="/api/vault")
app.register_blueprint(decrypt, url_prefix="/api/decrypt")
app.register_blueprint(encrypt, url_prefix="/api/encrypt")
app.register_blueprint(dashboard, url_prefix="/api/dashboard")
app.register_blueprint(login_history, url_prefix="/api/login-history")
app.register_blueprint(usb, url_prefix="/api/usb")

# DEVICE HISTORY
app.register_blueprint(
    device_history_bp,
    url_prefix="/api/devices"
)

# Face recognition has been disabled.
# No face blueprint import or registration is required.

# =========================================================
# HOME
# =========================================================

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "project": "CipherCore",
        "status": "Backend Running Successfully",
        "database": "Configured",
        "face_recognition": "Disabled",
    }), 200

# =========================================================
# HEALTH CHECK
# =========================================================

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "message": "CipherCore API is running",
    }), 200

# =========================================================
# DEBUG: REGISTERED ROUTES
# =========================================================

@app.route("/api/debug/routes", methods=["GET"])
def debug_routes():
    routes = []

    for rule in app.url_map.iter_rules():
        routes.append({
            "endpoint": rule.endpoint,
            "methods": sorted(rule.methods),
            "path": str(rule),
        })

    return jsonify({"routes": routes}), 200

# =========================================================
# JWT ERROR HANDLERS
# =========================================================

@jwt.unauthorized_loader
def missing_token(error):
    return jsonify({
        "message": "Login required",
        "error": error,
    }), 401


@jwt.invalid_token_loader
def invalid_token(error):
    return jsonify({
        "message": "Invalid login session",
        "error": error,
    }), 401


@jwt.expired_token_loader
def expired_token(jwt_header, jwt_payload):
    return jsonify({
        "message": "Login session expired. Please log in again.",
    }), 401


@jwt.revoked_token_loader
def revoked_token(jwt_header, jwt_payload):
    return jsonify({
        "message": "Login session has been revoked. Please log in again.",
    }), 401


@jwt.needs_fresh_token_loader
def fresh_token_required(jwt_header, jwt_payload):
    return jsonify({
        "message": "A fresh login session is required.",
    }), 401

# =========================================================
# DATABASE TABLE CREATION
# =========================================================

with app.app_context():
    # Creates missing tables only.
    # Does not delete or reset existing records.
    db.create_all()

    logger.info("Database initialized successfully.")

# =========================================================
# VAULT AUTOMATIC CLEANUP SCHEDULER
# =========================================================

def start_vault_scheduler():
    """
    Starts the Vault cleanup scheduler once,
    avoiding duplicate startup during Flask debug reload.
    """

    if app.debug:
        if os.environ.get("WERKZEUG_RUN_MAIN") != "true":
            logger.info(
                "Vault scheduler skipped in Flask reloader parent process."
            )
            return

    try:
        from services.vault_cleanup import start_vault_cleanup_scheduler

        start_vault_cleanup_scheduler(app)

        logger.info(
            "Vault automatic cleanup scheduler started."
        )

    except ImportError:
        logger.warning(
            "Vault cleanup scheduler could not start. "
            "Check APScheduler installation and vault_cleanup.py."
        )

    except Exception:
        logger.exception(
            "Error while starting Vault cleanup scheduler."
        )

# =========================================================
# START SERVER
# =========================================================

if __name__ == "__main__":

    start_vault_scheduler()

    print()
    print("========================================")
    print("         CIPHERCORE BACKEND")
    print("========================================")
    print("Server  : http://localhost:5000")
    print("Health  : http://localhost:5000/api/health")
    print("Devices : http://localhost:5000/api/devices/")
    print("Face    : Disabled")
    print("Vault   : Automatic cleanup scheduler")
    print("========================================")
    print()
    print("USB     : http://localhost:5000/api/usb/")

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True,
        use_reloader=True,
    )
