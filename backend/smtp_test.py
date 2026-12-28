import os
import smtplib
from dotenv import load_dotenv

load_dotenv()

server = os.getenv("MAIL_SERVER")
port = int(os.getenv("MAIL_PORT"))
username = os.getenv("MAIL_USERNAME")
password = os.getenv("MAIL_PASSWORD")

print("Server:", repr(server))
print("Port:", port)
print("Username:", repr(username))
print("Password:", "SET" if password else "MISSING")

try:
    print("\nConnecting to Gmail...")

    smtp = smtplib.SMTP(
        server,
        port,
        timeout=15
    )

    smtp.ehlo()

    print("Starting TLS...")

    smtp.starttls()

    smtp.ehlo()

    print("Logging in...")

    smtp.login(
        username,
        password
    )

    print("✅ Gmail SMTP connection successful!")

    smtp.quit()

except Exception as e:
    print("❌ SMTP Error:", repr(e))