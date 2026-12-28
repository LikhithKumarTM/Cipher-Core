from flask_mail import Mail, Message

mail = Mail()

def send_otp_email(email, otp):
    msg = Message(
        subject="CipherCore Password Reset OTP",
        recipients=[email]
    )

    msg.body = f"""
CipherCore Security Suite

Your OTP is: {otp}

This OTP is valid for 5 minutes.
Do not share this code.
"""

    mail.send(msg)