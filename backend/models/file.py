from database.database import db
from datetime import datetime


class File(db.Model):
    __tablename__ = "files"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    original_filename = db.Column(
        db.String(255),
        nullable=False
    )

    encrypted_filename = db.Column(
        db.String(255),
        nullable=False
    )

    file_size = db.Column(
        db.Integer,
        nullable=False
    )

    file_type = db.Column(
        db.String(100)
    )

    encryption_status = db.Column(
        db.String(20),
        default="Encrypted"
    )

    uploaded_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    # 30-Day Vault Retention
    last_accessed_at = db.Column(
        db.DateTime,
        nullable=True
    )

    expires_at = db.Column(
        db.DateTime,
        nullable=True
    )

    # Secure File Sharing
    share_token = db.Column(
        db.String(255),
        unique=True,
        nullable=True
    )

    share_expires_at = db.Column(
        db.DateTime,
        nullable=True
    )