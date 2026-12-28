from database.database import db
from datetime import datetime


class Vault(db.Model):
    __tablename__ = "vault"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    vault_name = db.Column(
        db.String(100),
        nullable=False
    )

    vault_password = db.Column(
        db.String(255),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )