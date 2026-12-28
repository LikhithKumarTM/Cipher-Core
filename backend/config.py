import os
from dotenv import load_dotenv
from urllib.parse import quote_plus

# =========================================================
# ABSOLUTE PATH RESOLUTION FOR .ENV
# =========================================================

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

backend_env = os.path.join(BASE_DIR, ".env")
root_env = os.path.join(os.path.dirname(BASE_DIR), ".env")

if os.path.exists(backend_env):
    load_dotenv(backend_env)
elif os.path.exists(root_env):
    load_dotenv(root_env)
else:
    load_dotenv()


class Config:

    # =====================================================
    # SECRET KEY
    # =====================================================

    SECRET_KEY = os.getenv("SECRET_KEY")

    if not SECRET_KEY:
        SECRET_KEY = "CipherCoreSecretKey2026"

    # =====================================================
    # DATABASE CONFIGURATION
    # =====================================================

    DB_USER = os.getenv("DB_USER", "root")
    DB_PASSWORD = os.getenv("DB_PASSWORD", "")
    DB_HOST = os.getenv("DB_HOST", "localhost")
    DB_PORT = os.getenv("DB_PORT", "3306")
    DB_NAME = os.getenv("DB_NAME", "ciphercore")

    SQLALCHEMY_DATABASE_URI = (
        f"mysql+pymysql://{quote_plus(DB_USER)}:"
        f"{quote_plus(DB_PASSWORD)}@"
        f"{DB_HOST}:{DB_PORT}/{DB_NAME}"
    )

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True
    }

    # =====================================================
    # EMAIL / SMTP CONFIGURATION
    # =====================================================

    MAIL_SERVER = os.getenv(
        "MAIL_SERVER",
        "smtp.gmail.com"
    )

    MAIL_PORT = int(
        os.getenv("MAIL_PORT", "587")
    )

    MAIL_USE_TLS = (
        os.getenv("MAIL_USE_TLS", "True")
        .strip()
        .lower() == "true"
    )

    MAIL_USERNAME = os.getenv(
        "MAIL_USERNAME"
    )

    MAIL_PASSWORD = os.getenv(
        "MAIL_PASSWORD"
    )

    MAIL_DEFAULT_SENDER = os.getenv(
        "MAIL_DEFAULT_SENDER",
        MAIL_USERNAME
    )

    # =====================================================
    # JWT CONFIGURATION
    # =====================================================

    JWT_SECRET_KEY = os.getenv(
        "JWT_SECRET_KEY"
    )

    if not JWT_SECRET_KEY:
        JWT_SECRET_KEY = "CipherCoreJWTSecret2026"

    # =====================================================
    # OTHER CONFIGURATION
    # =====================================================

    JSON_SORT_KEYS = False