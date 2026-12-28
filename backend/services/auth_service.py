from werkzeug.security import generate_password_hash
from werkzeug.security import check_password_hash


# =========================================================
# HASH PASSWORD
# =========================================================

def hash_password(password):
    return generate_password_hash(password)


# =========================================================
# CHECK PASSWORD
# =========================================================

def check_password(password, password_hash):

    return check_password_hash(
        password_hash,
        password
    )


# =========================================================
# VERIFY PASSWORD
# =========================================================
# Kept for your existing routes/login.py
# =========================================================

def verify_password(password, password_hash):

    return check_password_hash(
        password_hash,
        password
    )