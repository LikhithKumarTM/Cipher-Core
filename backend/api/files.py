from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from models.file import File
from database.database import db
import os
import uuid

files = Blueprint("files", __name__)

UPLOAD_FOLDER = "uploads"

# Create uploads folder if it doesn't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


@files.route("/upload", methods=["POST"])
@jwt_required()
def upload_file():
    try:
        user = get_jwt_identity()

        if "file" not in request.files:
            return jsonify({"message": "No file selected"}), 400

        uploaded_file = request.files["file"]

        if uploaded_file.filename == "":
            return jsonify({"message": "Invalid file"}), 400

        filename = secure_filename(uploaded_file.filename)
        unique_name = f"{uuid.uuid4().hex}_{filename}"

        save_path = os.path.join(UPLOAD_FOLDER, unique_name)
        uploaded_file.save(save_path)

        new_file = File(
            user_id=user["id"],
            original_name=filename,
            encrypted_name=unique_name,
            original_path=save_path,
            encrypted_path=save_path,
            file_size=os.path.getsize(save_path),
            file_type=uploaded_file.content_type,
            is_encrypted=False
        )

        db.session.add(new_file)
        db.session.commit()

        return jsonify({
            "message": "File uploaded successfully",
            "file": new_file.to_dict()
        }), 201

    except Exception as e:
        return jsonify({"message": str(e)}), 500


@files.route("/", methods=["GET"])
@jwt_required()
def get_files():
    user = get_jwt_identity()

    file_list = File.query.filter_by(user_id=user["id"]).all()

    return jsonify({
        "count": len(file_list),
        "files": [f.to_dict() for f in file_list]
    })


@files.route("/<int:file_id>", methods=["DELETE"])
@jwt_required()
def delete_file(file_id):
    user = get_jwt_identity()

    file = File.query.filter_by(
        id=file_id,
        user_id=user["id"]
    ).first()

    if not file:
        return jsonify({"message": "File not found"}), 404

    if os.path.exists(file.original_path):
        os.remove(file.original_path)

    db.session.delete(file)
    db.session.commit()

    return jsonify({
        "message": "File deleted successfully"
    })