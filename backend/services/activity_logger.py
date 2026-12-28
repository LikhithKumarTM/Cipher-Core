
import logging

from database.database import db
from models.log import ActivityLog


logger = logging.getLogger(__name__)


# =========================================================
# CREATE ACTIVITY LOG
# =========================================================
def create_activity_log(
    user_id,
    action,
    description,
    ip_address="127.0.0.1"
):
    """
    Create a security activity log without interrupting
    the main application operation if logging fails.

    Existing function arguments are preserved for compatibility.
    """

    if not user_id:
        logger.warning(
            "Activity log skipped because user_id is missing."
        )
        return False

    try:
        log = ActivityLog(
            user_id=user_id,
            action=str(action or "UNKNOWN"),
            description=str(description or ""),
            ip_address=ip_address or "127.0.0.1"
        )

        db.session.add(log)
        db.session.commit()

        return True

    except Exception:
        db.session.rollback()

        logger.exception(
            "Failed to save activity log: action=%s, user_id=%s",
            action,
            user_id
        )

        return False
