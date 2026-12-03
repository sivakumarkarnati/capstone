from flask import Blueprint, g, jsonify, request
from app.db import execute, query_all, query_one
from middleware.auth_middleware import token_required

support_bp = Blueprint("support", __name__, url_prefix="/api/support")


@support_bp.route("/complaints", methods=["GET", "POST"])
@token_required
def complaints():
    uid = g.current_user["id"]
    if request.method == "GET":
        rows = query_all(
            """
            SELECT c.*, pb.booking_code
            FROM complaints c
            LEFT JOIN pickup_bookings pb ON pb.id = c.booking_id
            WHERE c.user_id = %s
            ORDER BY c.created_at DESC
            """,
            (uid,),
        )
        return jsonify({"complaints": rows}), 200

    data = request.get_json(silent=True) or {}
    subject = (data.get("subject") or "").strip()
    category = (data.get("category") or "General").strip()
    description = (data.get("description") or "").strip()
    booking_code = (data.get("booking_code") or "").strip().upper()

    if len(subject) < 4 or len(description) < 10:
        return jsonify({"error": "Please enter a clear subject (4+ chars) and description (10+ chars)."}), 400

    booking_id = None
    if booking_code:
        booking = query_one("SELECT id FROM pickup_bookings WHERE booking_code = %s AND user_id = %s", (booking_code, uid))
        if not booking:
            return jsonify({"error": f"Booking ID '{booking_code}' not found in your account."}), 404
        booking_id = booking["id"]

    cid = execute(
        """
        INSERT INTO complaints (user_id, booking_id, subject, category, description, status)
        VALUES (%s, %s, %s, %s, %s, 'open')
        """,
        (uid, booking_id, subject, category, description),
    )
    created = query_one("SELECT * FROM complaints WHERE id = %s", (cid,))
    return jsonify({"message": "Support ticket submitted. Our team will respond shortly.", "complaint": created}), 201


@support_bp.route("/feedback", methods=["GET", "POST"])
@token_required
def feedback():
    uid = g.current_user["id"]
    if request.method == "GET":
        rows = query_all(
            """
            SELECT f.*, pb.booking_code
            FROM feedback f
            LEFT JOIN pickup_bookings pb ON pb.id = f.booking_id
            WHERE f.user_id = %s
            ORDER BY f.created_at DESC
            """,
            (uid,),
        )
        return jsonify({"feedback": rows}), 200

    data = request.get_json(silent=True) or {}
    try:
        rating = int(data.get("rating", 0))
    except (TypeError, ValueError):
        rating = 0
    comment = (data.get("comment") or "").strip()
    booking_id = data.get("booking_id")

    if rating < 1 or rating > 5:
        return jsonify({"error": "Rating must be between 1 and 5."}), 400
    if len(comment) < 5:
        return jsonify({"error": "Please write a brief feedback comment."}), 400

    parsed_booking_id = None
    if booking_id not in (None, ""):
        try:
            parsed_booking_id = int(booking_id)
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid booking_id."}), 400
        booking = query_one("SELECT id FROM pickup_bookings WHERE id = %s AND user_id = %s", (parsed_booking_id, uid))
        if not booking:
            return jsonify({"error": "Referenced booking not found in your account."}), 404

    fid = execute(
        "INSERT INTO feedback (user_id, booking_id, rating, comment, is_featured) VALUES (%s, %s, %s, %s, FALSE)",
        (uid, parsed_booking_id, rating, comment),
    )
    created = query_one("SELECT * FROM feedback WHERE id = %s", (fid,))
    return jsonify({"message": "Thank you for your feedback!", "feedback": created}), 201
