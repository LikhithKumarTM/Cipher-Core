import smtplib
import logging
import ssl

from email.mime.text import MIMEText
from email.utils import formataddr

from config import Config

logger = logging.getLogger(__name__)


def send_email(receiver, subject, body):
    """
    Send an email using the SMTP configuration in Config.

    Returns:
        True: Email accepted by SMTP server.

    Raises:
        RuntimeError: If SMTP connection or email sending fails.
    """

    sender = Config.MAIL_DEFAULT_SENDER or Config.MAIL_USERNAME
    username = Config.MAIL_USERNAME
    password = Config.MAIL_PASSWORD
    mail_server = Config.MAIL_SERVER
    mail_port = int(Config.MAIL_PORT)
    use_tls = Config.MAIL_USE_TLS

    # Validate configuration
    if not receiver:
        raise ValueError("Recipient email is missing.")

    if not all([
        sender,
        username,
        password,
        mail_server
    ]):
        raise RuntimeError(
            "Missing SMTP configuration. "
            "Check your .env and config.py."
        )

    # Create email message
    msg = MIMEText(body, "plain", "utf-8")

    msg["Subject"] = subject
    msg["From"] = formataddr(
        ("CipherCore Security Suite", sender)
    )
    msg["To"] = receiver

    context = ssl.create_default_context()

    try:

        logger.info(
            "Connecting to SMTP server %s:%s",
            mail_server,
            mail_port
        )

        with smtplib.SMTP(
            mail_server,
            mail_port,
            timeout=30
        ) as server:

            server.ehlo()

            if use_tls:

                server.starttls(context=context)
                server.ehlo()

            server.login(username, password)

            server.sendmail(
                sender,
                [receiver],
                msg.as_string()
            )

        logger.info("Email successfully accepted by SMTP server.")

        return True

    except smtplib.SMTPResponseException as exc:

        error_message = (
            exc.smtp_error.decode(
                "utf-8",
                errors="replace"
            )
            if isinstance(exc.smtp_error, bytes)
            else str(exc.smtp_error)
        )

        logger.error(
            "SMTP rejected email. Code: %s, Message: %s",
            exc.smtp_code,
            error_message
        )

        if (
            exc.smtp_code == 550
            and (
                "5.4.5" in error_message
                or "sending limit" in error_message.lower()
            )
        ):

            raise RuntimeError(
                "Gmail sending limit reached. "
                "Please try again later."
            ) from exc

        raise RuntimeError(
            f"SMTP rejected the email. "
            f"Code: {exc.smtp_code}"
        ) from exc

    except (
        smtplib.SMTPException,
        OSError,
        ssl.SSLError
    ) as exc:

        logger.exception(
            "SMTP connection or sending failed."
        )

        raise RuntimeError(
            "Could not connect to or send email "
            "through the SMTP server."
        ) from exc