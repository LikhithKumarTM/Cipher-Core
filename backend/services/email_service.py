import json
import logging
import os
import urllib.error
import urllib.request

logger = logging.getLogger(__name__)

RESEND_API_URL = "https://api.resend.com/emails"


def _send_via_webhook(receiver, subject, body, webhook_url, webhook_secret):
    """Send email via HTTPS webhook (e.g. Google Apps Script Web App)."""

    payload = {
        "to": receiver,
        "subject": subject,
        "body": body,
    }

    if webhook_secret:
        payload["secret"] = webhook_secret

    request = urllib.request.Request(
        webhook_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "CipherCore-OTP-Service/1.0",
        },
        method="POST",
    )

    try:
        logger.info("Sending email through HTTPS email webhook.")

        # urllib follows Google Apps Script's 302 redirect with GET automatically,
        # returning the JSON output produced by doPost().
        with urllib.request.urlopen(request, timeout=30) as response:
            raw_body = response.read().decode("utf-8", errors="replace").strip()

        try:
            result = json.loads(raw_body)
        except json.JSONDecodeError as exc:
            logger.error(
                "Email webhook returned non-JSON response: %s",
                raw_body[:300],
            )
            raise RuntimeError(
                "Email webhook returned an invalid response."
            ) from exc

        if result.get("status") != "success":
            error_msg = str(result.get("message") or "Unknown webhook error")
            logger.error("Email webhook rejected request: %s", error_msg)
            raise RuntimeError(f"Email webhook failed: {error_msg}")

        logger.info("Email accepted by HTTPS email webhook.")
        return True

    except urllib.error.HTTPError as exc:
        error_body = exc.read().decode("utf-8", errors="replace")
        logger.error(
            "Email webhook HTTP error. HTTP %s: %s",
            exc.code,
            error_body[:500],
        )
        raise RuntimeError(
            f"Email webhook sending failed. HTTP {exc.code}."
        ) from exc

    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        logger.exception("Email webhook connection failed.")
        raise RuntimeError(
            "Could not connect to email webhook service."
        ) from exc


def _send_via_resend(receiver, subject, body):
    """Send email through Resend HTTPS API."""

    api_key = os.getenv("RESEND_API_KEY")
    sender = os.getenv(
        "RESEND_FROM",
        "CipherCore <onboarding@resend.dev>",
    )

    if not api_key:
        raise RuntimeError(
            "Missing email configuration. Set EMAIL_WEBHOOK_URL "
            "(recommended free option) or RESEND_API_KEY."
        )

    payload = {
        "from": sender,
        "to": [receiver],
        "subject": subject,
        "text": body,
    }

    request = urllib.request.Request(
        RESEND_API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "CipherCore-OTP-Service/1.0",
        },
        method="POST",
    )

    try:
        logger.info("Sending email through Resend API.")

        with urllib.request.urlopen(request, timeout=30) as response:
            result = json.loads(response.read().decode("utf-8"))

        email_id = result.get("id")

        if not email_id:
            raise RuntimeError("Resend did not return an email ID.")

        logger.info("Email accepted by Resend. ID: %s", email_id)
        return True

    except urllib.error.HTTPError as exc:
        error_body = exc.read().decode("utf-8", errors="replace")
        logger.error(
            "Resend API rejected email. HTTP %s: %s",
            exc.code,
            error_body,
        )
        raise RuntimeError(
            f"Resend email sending failed. HTTP {exc.code}."
        ) from exc

    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        logger.exception("Resend connection failed.")
        raise RuntimeError(
            "Could not connect to Resend email service."
        ) from exc


def send_email(receiver, subject, body):
    """
    Send email via configured HTTPS provider.

    Priority:
    1. EMAIL_WEBHOOK_URL (+ optional EMAIL_WEBHOOK_SECRET) — works free on
       Render without a custom domain (e.g. Google Apps Script Web App).
    2. RESEND_API_KEY (+ RESEND_FROM) — requires a verified domain to send
       to recipients other than your Resend account email.
    """

    if not receiver:
        raise ValueError("Recipient email is missing.")

    webhook_url = (os.getenv("EMAIL_WEBHOOK_URL") or "").strip()
    webhook_secret = (os.getenv("EMAIL_WEBHOOK_SECRET") or "").strip()

    if webhook_url:
        return _send_via_webhook(
            receiver,
            subject,
            body,
            webhook_url,
            webhook_secret,
        )

    return _send_via_resend(receiver, subject, body)
