
import logging
import base64
import binascii

from flask import Blueprint, request, jsonify
from services.face_service import extract_face

# =========================================================
# CONFIGURATION
# =========================================================

face_bp = Blueprint("face", __name__)
logger = logging.getLogger("ciphercore.face")

MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB decoded image
MAX_REQUEST_SIZE = 8 * 1024 * 1024  # 8 MB request body

# =========================================================
# FACE IMAGE VALIDATION API
# Endpoint: POST /api/face/validate
# =========================================================

@face_bp.route("/validate", methods=["POST", "OPTIONS"])
def validate_face():
    """
    Validates a submitted face image using the existing face service.

    Expected JSON:
    {
        "image": "data:image/jpeg;base64,..."
    }

    This endpoint checks image quality through extract_face().
    It does not independently verify a person's identity.
    """

    # Flask-CORS normally handles preflight OPTIONS requests.
    if request.method == "OPTIONS":
        return "", 204

    try:
        # -------------------------------------------------
        # 1. Validate request size
        # -------------------------------------------------

        if request.content_length is not None:
            if request.content_length > MAX_REQUEST_SIZE:
                return jsonify({
                    "valid": False,
                    "message": "Request is too large. Capture a smaller image."
                }), 413

        # -------------------------------------------------
        # 2. Validate JSON body
        # -------------------------------------------------

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "valid": False,
                "message": "Invalid request. Send a JSON object containing the image."
            }), 400

        image_data = data.get("image")

        if not isinstance(image_data, str) or not image_data.strip():
            return jsonify({
                "valid": False,
                "message": "Face image is required."
            }), 400

        image_data = image_data.strip()

        # -------------------------------------------------
        # 3. Support Base64 data URLs and plain Base64
        # -------------------------------------------------

        if image_data.startswith("data:"):
            try:
                header, image_data = image_data.split(",", 1)
            except ValueError:
                return jsonify({
                    "valid": False,
                    "message": "Invalid image data URL."
                }), 400

            if ";base64" not in header.lower():
                return jsonify({
                    "valid": False,
                    "message": "Image must be Base64 encoded."
                }), 400

            allowed_types = (
                "data:image/jpeg",
                "data:image/jpg",
                "data:image/png",
                "data:image/webp",
            )

            if not header.lower().startswith(allowed_types):
                return jsonify({
                    "valid": False,
                    "message": "Use a JPEG, PNG, or WebP image."
                }), 400

        # Check encoded length before decoding.
        if len(image_data) > ((MAX_IMAGE_SIZE + 2) // 3) * 4 + 8:
            return jsonify({
                "valid": False,
                "message": "Image is too large. Capture a smaller photo."
            }), 413

        # -------------------------------------------------
        # 4. Validate Base64 data
        # -------------------------------------------------

        try:
            decoded_image = base64.b64decode(
                image_data,
                validate=True
            )
        except (binascii.Error, ValueError):
            return jsonify({
                "valid": False,
                "message": "The image data is invalid or corrupted."
            }), 400

        if not decoded_image:
            return jsonify({
                "valid": False,
                "message": "The uploaded image is empty."
            }), 400

        if len(decoded_image) > MAX_IMAGE_SIZE:
            return jsonify({
                "valid": False,
                "message": "Image exceeds the 5 MB limit."
            }), 413

        # -------------------------------------------------
        # 5. Validate image with existing face service
        # -------------------------------------------------

        # Pass the original input format because the existing
        # extract_face() service may expect a Base64 data URL.
        original_image = data["image"].strip()

        face = extract_face(original_image)

        if face is None or face is False:
            return jsonify({
                "valid": False,
                "message": (
                    "Face image was rejected. Ensure one face is visible, "
                    "improve lighting, move closer, and hold still."
                )
            }), 422

        # -------------------------------------------------
        # 6. Return success
        # -------------------------------------------------

        return jsonify({
            "valid": True,
            "message": "Face image passed the available quality checks."
        }), 200

    except Exception:
        logger.exception("CipherCore face validation failed")

        return jsonify({
            "valid": False,
            "message": (
                "The server could not validate the image. "
                "Check the Flask terminal for details."
            )
        }), 500
