from app import app
from services.email_service import send_email


with app.app_context():

    send_email(
        "ciphercore2027@gmail.com",
        "CipherCore Test Email",
        """
Hello,

This is a test email from CipherCore.

If you received this message, the CipherCore
email service is working correctly.

Regards,
CipherCore Security Team
"""
    )

    print("✅ Mail Sent Successfully")