
import logging
from flask import request

logger = logging.getLogger(__name__)

FIXED_LOCATION = "Belekere, Channapatna, Karnataka, India"


def get_client_ip():
    """Get the client IP observed by Flask."""
    return request.remote_addr or "Unavailable"


def get_ip_location(ip_address=None):
    """
    Return the configured location for CipherCore login history.

    This is a fixed display location, not GPS or IP-based detection.
    """
    return FIXED_LOCATION
