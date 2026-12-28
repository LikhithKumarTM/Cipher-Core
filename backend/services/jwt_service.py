import jwt
from datetime import datetime, timedelta

from config import Config


# =========================================================
# GENERATE TOKEN
# =========================================================

def generate_token(user):

    payload = {
        "id": user.id,
        "email": user.email,
        "exp": datetime.utcnow() + timedelta(days=1)
    }

    token = jwt.encode(
        payload,
        Config.JWT_SECRET_KEY,
        algorithm="HS256"
    )

    return token


# =========================================================
# VERIFY TOKEN
# =========================================================

def verify_token(token):

    try:

        # -------------------------------------------------
        # Decode JWT
        # -------------------------------------------------

        payload = jwt.decode(
            token,
            Config.JWT_SECRET_KEY,
            algorithms=["HS256"]
        )

        # -------------------------------------------------
        # IMPORTANT
        #
        # Flask-JWT-Extended stores user ID as "sub"
        # while our application expects "id".
        #
        # Convert:
        #
        #     sub -> id
        #
        # -------------------------------------------------

        if "id" not in payload and "sub" in payload:

            try:
                payload["id"] = int(payload["sub"])
            except (ValueError, TypeError):

                payload["id"] = payload["sub"]


        # -------------------------------------------------
        # Make sure user ID exists
        # -------------------------------------------------

        if not payload.get("id"):

            return None


        # -------------------------------------------------
        # Return normalized user data
        # -------------------------------------------------

        return payload


    # -----------------------------------------------------
    # TOKEN EXPIRED
    # -----------------------------------------------------

    except jwt.ExpiredSignatureError:

        print("JWT ERROR: Token expired")

        return None


    # -----------------------------------------------------
    # INVALID TOKEN
    # -----------------------------------------------------

    except jwt.InvalidTokenError as e:

        print(
            "JWT ERROR: Invalid token:",
            str(e)
        )

        return None


    # -----------------------------------------------------
    # OTHER ERROR
    # -----------------------------------------------------

    except Exception as e:

        print(
            "JWT VERIFY ERROR:",
            repr(e)
        )

        return None