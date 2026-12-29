
import json
import logging
import os
import urllib.request
import urllib.error

logger = logging.getLogger(__name__)

RESEND_API_URL = "https://api.resend.com/emails"


def send_email(receiver, subject, body):
    """
    Send email through Resend HTTPS API.

    Returns:
        True: Email accepted by Resend.

    Raises:
        RuntimeError: If configuration or email sending fails.
    """

    api_key = os.getenv("RESEND_API_KEY")
    sender = os.getenv(
        "RESEND_FROM",
        "CipherCore <onboarding@resend.dev>"
    )

    if not receiver:
        raise ValueError("Recipient email is missing.")

    if not api_key:
        raise RuntimeError(
            "Missing RESEND_API_KEY environment variable."
        )

    payload = {
        "from": sender,
        "to": [receiver],
        "subject": subject,
        "text": body
    }

    request = urllib.request.Request(
        RESEND_API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        },
        method="POST"
    )

    try:
        logger.info("Sending email through Resend API.")

        with urllib.request.urlopen(
            request,
            timeout=30
        ) as response:

            result = json.loads(
                response.read().decode("utf-8")
            )

            email_id = result.get("id")

            if not email_id:
                raise RuntimeError(
                    "Resend did not return an email ID."
                )

            logger.info(
                "Email accepted by Resend. ID: %s",
                email_id
            )

            return True

    except urllib.error.HTTPError as exc:

        error_body = exc.read().decode(
            "utf-8",
            errors="replace"
        )

        logger.error(
            "Resend API rejected email. HTTP %s: %s",
            exc.code,
            error_body
        )

        raise RuntimeError(
            f"Resend email sending failed. HTTP {exc.code}."
        ) from exc

    except (
        urllib.error.URLError,
        TimeoutError,
        OSError
    ) as exc:

        logger.exception("Resend connection failed.")

        raise RuntimeError(
            "Could not connect to Resend email service."
        ) from exc
