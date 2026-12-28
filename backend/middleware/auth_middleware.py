import jwt
from functools import wraps

from flask import request, jsonify

from config import Config


# =========================================================
# TOKEN REQUIRED MIDDLEWARE
# =========================================================

def token_required(f):

    @wraps(f)
    def decorated(*args, **kwargs):

        # -------------------------------------------------
        # Get Authorization header
        # -------------------------------------------------

        auth_header = request.headers.get("Authorization")

        if not auth_header:

            return jsonify({
                "message": "Authentication token is missing"
            }), 401


        # -------------------------------------------------
        # Check Bearer format
        # -------------------------------------------------

        if not auth_header.startswith("Bearer "):

            return jsonify({
                "message": "Invalid authorization format"
            }), 401


        # -------------------------------------------------
        # Extract token
        # -------------------------------------------------

        token = auth_header.split(
            " ",
            1
        )[1].strip()


        if not token:

            return jsonify({
                "message": "Authentication token is empty"
            }), 401


        # -------------------------------------------------
        # Verify JWT
        # -------------------------------------------------

        try:

            payload = jwt.decode(
                token,
                Config.JWT_SECRET_KEY,
                algorithms=["HS256"]
            )


        except jwt.ExpiredSignatureError:

            return jsonify({
                "message": "Login session expired. Please login again."
            }), 401


        except jwt.InvalidTokenError as e:

            print(
                "JWT INVALID:",
                repr(e)
            )

            return jsonify({
                "message": "Invalid authentication token"
            }), 401


        except Exception as e:

            print(
                "JWT ERROR:",
                repr(e)
            )

            return jsonify({
                "message": "Authentication failed"
            }), 401


        # -------------------------------------------------
        # Attach user information to request
        # -------------------------------------------------

        request.current_user = payload


        # -------------------------------------------------
        # Continue to protected route
        # -------------------------------------------------

        return f(*args, **kwargs)


    return decorated