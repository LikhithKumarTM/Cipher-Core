from datetime import datetime
from database.database import db

class LoginHistory(db.Model):
    __tablename__ = "login_history"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    ip_address = db.Column(db.String(100))
    browser = db.Column(db.String(100))
    operating_system = db.Column(db.String(100))
    login_time = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    logout_time = db.Column(db.DateTime, nullable=True)
    login_location = db.Column(db.String(255), nullable=True)
    logout_location = db.Column(db.String(255), nullable=True)
