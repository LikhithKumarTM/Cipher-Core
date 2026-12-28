# backend/services/vault_cleanup.py

import os
from datetime import datetime, timedelta

from apscheduler.schedulers.background import BackgroundScheduler

from database.database import db
from models.file import File


RETENTION_DAYS = 30

# This assumes encrypted files are stored in backend/encrypted.
# Change this path if CipherCore stores encrypted files elsewhere.
BACKEND_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

ENCRYPTED_DIR = os.path.join(
    BACKEND_DIR,
    "encrypted"
)


def utc_now():
    return datetime.utcnow()


def get_encrypted_path(record):
    return os.path.join(
        ENCRYPTED_DIR,
        record.encrypted_filename
    )


def cleanup_expired_vault_files(app):
    """
    Delete files whose 30-day inactivity period has expired.
    Runs inside Flask application context.
    """

    with app.app_context():

        now = utc_now()
        deleted_count = 0

        try:
            records = File.query.all()

            for record in records:

                # Initialize retention for older records
                # which do not yet have expiry timestamps.
                if record.last_accessed_at is None:
                    record.last_accessed_at = (
                        record.uploaded_at or now
                    )

                if record.expires_at is None:
                    record.expires_at = (
                        record.last_accessed_at
                        + timedelta(days=RETENTION_DAYS)
                    )

                # Delete only expired records.
                if record.expires_at <= now:

                    file_path = get_encrypted_path(record)

                    # Delete encrypted file from storage.
                    if os.path.isfile(file_path):
                        try:
                            os.remove(file_path)

                        except OSError as file_error:
                            print(
                                "VAULT FILE DELETE ERROR:",
                                record.id,
                                file_error
                            )

                            # Do not delete the database record
                            # if the encrypted file could not
                            # be deleted.
                            continue

                    # Delete database record.
                    db.session.delete(record)
                    deleted_count += 1

            db.session.commit()

            if deleted_count:
                print(
                    f"[Vault Cleanup] Deleted "
                    f"{deleted_count} expired file(s)."
                )

            else:
                print(
                    "[Vault Cleanup] No expired files found."
                )

        except Exception as error:

            db.session.rollback()

            print(
                "[Vault Cleanup ERROR]:",
                error
            )


# =========================================================
# SCHEDULER
# =========================================================

scheduler = BackgroundScheduler(
    timezone="UTC"
)


def start_vault_cleanup_scheduler(app):
    """
    Starts periodic cleanup.

    Executes cleanup once at startup and every hour.
    """

    if scheduler.running:
        return

    # Run initial cleanup when the scheduler starts.
    scheduler.add_job(
        func=lambda: cleanup_expired_vault_files(app),
        trigger="date",
        id="vault_initial_cleanup",
        replace_existing=True
    )

    # Run every hour.
    scheduler.add_job(
        func=lambda: cleanup_expired_vault_files(app),
        trigger="interval",
        hours=1,
        id="vault_hourly_cleanup",
        replace_existing=True
    )

    scheduler.start()

    print("[Vault Cleanup] Scheduler started.")