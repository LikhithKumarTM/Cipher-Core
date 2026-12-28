import re


def is_valid_email(email):
    if not email:
        return False

    email = email.strip().lower()

    # Basic email format validation
    pattern = r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$"

    return re.match(pattern, email) is not None


def is_valid_phone(phone):
    if not phone:
        return False

    phone = phone.strip()

    # Indian 10-digit mobile number
    pattern = r"^[6-9][0-9]{9}$"

    return re.match(pattern, phone) is not None


def is_valid_password(password):
    if not password:
        return False

    if len(password) < 8:
        return False

    # At least one letter
    if not re.search(r"[A-Za-z]", password):
        return False

    # At least one number
    if not re.search(r"[0-9]", password):
        return False

    return True