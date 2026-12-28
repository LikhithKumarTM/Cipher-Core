
from datetime import datetime

from database.database import db


class UsageSession(db.Model):
    __tablename__ = "usage_sessions"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    login_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow,
        index=True,
    )

    logout_at = db.Column(
        db.DateTime,
        nullable=True,
    )

    duration_seconds = db.Column(
        db.Integer,
        nullable=False,
        default=0,
    )

    status = db.Column(
        db.String(20),
        nullable=False,
        default="active",
    )

    ip_address = db.Column(
        db.String(45),
        nullable=True,
    )

    user_agent = db.Column(
        db.String(255),
        nullable=True,
    )

    def to_dict(self):
        duration = max(0, self.duration_seconds or 0)

        return {
            "id": self.id,
            "user_id": self.user_id,
            "login_at": (
                self.login_at.isoformat() + "Z"
                if self.login_at else None
            ),
            "logout_at": (
                self.logout_at.isoformat() + "Z"
                if self.logout_at else None
            ),
            "duration_seconds": duration,
            "duration_minutes": round(duration / 60, 2),
            "status": self.status,
            "ip_address": self.ip_address,
        }
