from flask import Blueprint, jsonify, request
from app.db import query_one
from services.ai_classifier_service import analyze_ewaste_image
from services.file_service import allowed_file

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


@ai_bp.route("/identify", methods=["POST"])
def identify_ewaste():
    if "image" not in request.files:
        return jsonify({"error": "Please upload an electronic product image."}), 400

    image_file = request.files["image"]
    if not image_file or not image_file.filename:
        return jsonify({"error": "No image file selected."}), 400

    if not allowed_file(image_file.filename):
        return jsonify({"error": "Invalid file type. Allowed formats: PNG, JPG, JPEG, WEBP."}), 400

    hint_text = (request.form.get("description") or "").strip()

    try:
        result = analyze_ewaste_image(image_file, hint_text=hint_text)
    except Exception:
        return jsonify({"error": "Could not inspect uploaded image. Please ensure it is a valid image file."}), 400

    category = query_one(
        "SELECT id, name, slug, points_per_kg FROM waste_categories WHERE name = %s",
        (result["recommended_recycling_category"],),
    )
    if category:
        result["recommended_category_id"] = category["id"]
        result["estimated_points_per_kg"] = category["points_per_kg"]

    return jsonify(result), 200
