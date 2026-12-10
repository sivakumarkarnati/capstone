from datetime import datetime
import secrets
from flask import Blueprint, g, jsonify, request

from app.db import db_cursor, query_all, query_one
from middleware.auth_middleware import roles_required, token_required
from models.constants import TIME_SLOTS
from services.notification_service import create_notification

dropoff_bp = Blueprint("dropoff", __name__, url_prefix="/api/dropoff")


@dropoff_bp.route("/estimate", methods=["POST"])
@token_required
def estimate_value():
    data = request.get_json(silent=True) or {}
    items = data.get("items") or []
    if not isinstance(items, list):
        return jsonify({"error": "Items must be a list."}), 400
    total_weight = 0.0
    estimate = 0.0
    for item in items:
        category_id = item.get("category_id")
        try:
            weight = float(item.get("weight_kg", 0))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid weight."}), 400
        if weight <= 0:
            return jsonify({"error": "Weight must be greater than zero."}), 400
        price = query_one(
            """
            SELECT minimum_rate_per_kg
            FROM e_waste_prices
            WHERE category_id = %s AND is_active = TRUE
            ORDER BY effective_from DESC LIMIT 1
            """,
            (category_id,),
        )
        if not price:
            continue
        total_weight += weight
        estimate += weight * float(price["minimum_rate_per_kg"])
    return jsonify({
        "estimated_weight_kg": round(total_weight, 2),
        "estimated_minimum_value": round(estimate, 2),
        "disclaimer": "Estimated prices are not guaranteed payments. Final value depends on inspection and material condition.",
    }), 200


@dropoff_bp.route("/bookings", methods=["POST"])
@token_required
def create_dropoff():
    data = request.get_json(silent=True) or {}
    try:
        centre_id = int(data["centre_id"])
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "Please select a valid verified collection centre."}), 400
    centre = query_one("SELECT id, name FROM recycling_centres WHERE id = %s AND is_verified = TRUE", (centre_id,))
    if not centre:
        return jsonify({"error": "Selected collection centre was not found or is not verified."}), 404

    pickup_date = (data.get("pickup_date") or "").strip()
    time_slot = (data.get("time_slot") or "").strip()
    if not pickup_date or not time_slot:
        return jsonify({"error": "Drop-off date and time slot are required."}), 400
    try:
        datetime.strptime(pickup_date, "%Y-%m-%d")
    except ValueError:
        return jsonify({"error": "Drop-off date must be in YYYY-MM-DD format."}), 400
    if time_slot not in TIME_SLOTS:
        return jsonify({"error": "Please select a valid drop-off time slot."}), 400
    # pyrefly: ignore[unknown-name]
    if not items or not isinstance(items, list):
        return jsonify({"error": "Please add at least one e-waste item."}), 400

    estimated_weight = 0.0
    estimated_value = 0.0
    validated_items = []
    # pyrefly: ignore[unknown-name]
    for item in items:
        try:
            category_id = int(item["category_id"])
            quantity = int(item.get("quantity", 1))
            weight = float(item["weight_kg"])
        except (KeyError, TypeError, ValueError):
            return jsonify({"error": "Invalid drop-off item details."}), 400
        product_name = (item.get("product_name") or "").strip()
        if not product_name:
            return jsonify({"error": "Product name is required for every drop-off item."}), 400
        if quantity < 1 or weight <= 0:
            return jsonify({"error": "Quantity and weight must be greater than zero."}), 400
        category = query_one(
            "SELECT wc.id, ep.minimum_rate_per_kg FROM waste_categories wc LEFT JOIN e_waste_prices ep ON ep.category_id = wc.id AND ep.is_active = TRUE WHERE wc.id = %s AND wc.is_active = TRUE",
            (category_id,),
        )
        if not category:
            return jsonify({"error": "Selected waste category does not exist."}), 400
        estimated_weight += weight
        estimated_value += weight * float(category["minimum_rate_per_kg"] or 0)
        validated_items.append({
            "category_id": category_id,
            "product_name": product_name,
            "quantity": quantity,
            "weight_kg": weight,
        })

    year = pickup_date[:4]
    qr_token = secrets.token_urlsafe(24)
    booking_code = f"DO-{year}-{secrets.token_hex(4).upper()}"
    with db_cursor(commit=True) as (cursor, _):
        cursor.execute(
            """
            INSERT INTO dropoff_bookings
            (booking_code, user_id, centre_id, pickup_date, time_slot, status,
             estimated_total_weight_kg, estimated_minimum_value, qr_token, notes)
            VALUES (%s, %s, %s, %s, %s, 'Booking Confirmed', %s, %s, %s, %s)
            """,
            (booking_code, g.current_user["id"], centre_id, pickup_date, time_slot,
             round(estimated_weight, 2), round(estimated_value, 2), qr_token,
             (data.get("notes") or "").strip()),
        )
        dropoff_id = cursor.lastrowid
        for item in validated_items:
            cursor.execute(
                """
                INSERT INTO dropoff_items (dropoff_id, category_id, product_name, quantity, approx_weight_kg)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (dropoff_id, item["category_id"], item["product_name"], item["quantity"], item["weight_kg"]),
            )
    create_notification(
        g.current_user["id"],
        "Self Drop-Off Confirmed",
        f"Your drop-off {booking_code} is confirmed at {centre['name']}.",
        notif_type="booking_confirmation",
    )
    booking = query_one(
        """
        SELECT db.*, rc.name AS centre_name, rc.address, rc.city, rc.state, rc.pin_code,
               rc.latitude, rc.longitude, rc.contact_number, rc.operating_hours
        FROM dropoff_bookings db
        JOIN recycling_centres rc ON rc.id = db.centre_id
        WHERE db.id = %s
        """,
        (dropoff_id,),
    )
    if not booking:
        return jsonify({"error": "Failed to load created drop-off booking."}), 500
    booking["items"] = query_all(
        """SELECT di.*, wc.name AS category_name
           FROM dropoff_items di JOIN waste_categories wc ON wc.id = di.category_id
           WHERE di.dropoff_id = %s""",
        (dropoff_id,),
    )
    return jsonify({"message": "Self drop-off booking confirmed.", "booking": booking}), 201


@dropoff_bp.route("/bookings", methods=["GET"])
@token_required
def list_my_dropoffs():
    bookings = query_all(
        """
        SELECT db.*, rc.name AS centre_name, rc.address, rc.city, rc.pin_code
        FROM dropoff_bookings db
        JOIN recycling_centres rc ON rc.id = db.centre_id
        WHERE db.user_id = %s
        ORDER BY db.created_at DESC
        """,
        (g.current_user["id"],),
    )
    for booking in bookings:
        booking["items"] = query_all(
            """SELECT di.*, wc.name AS category_name
               FROM dropoff_items di JOIN waste_categories wc ON wc.id = di.category_id
               WHERE di.dropoff_id = %s""",
            (booking["id"],),
        )
    return jsonify({"bookings": bookings}), 200


@dropoff_bp.route("/staff/search", methods=["GET"])
@roles_required("centre_staff")
def staff_search():
    staff = query_one("SELECT * FROM centre_staff WHERE user_id = %s AND is_active = TRUE", (g.current_user["id"],))
    if not staff:
        return jsonify({"error": "Collection centre staff profile not found."}), 404
    code = (request.args.get("code") or "").strip().upper()
    token = (request.args.get("token") or "").strip()
    if code:
        booking = query_one(
            "SELECT * FROM dropoff_bookings WHERE booking_code = %s AND centre_id = %s",
            (code, staff["centre_id"]),
        )
    elif token:
        booking = query_one(
            "SELECT * FROM dropoff_bookings WHERE qr_token = %s AND centre_id = %s",
            (token, staff["centre_id"]),
        )
    else:
        return jsonify({"error": "Provide a booking code or QR token."}), 400
    if not booking:
        return jsonify({"error": "Drop-off booking not found for your centre."}), 404
    return jsonify({"booking": booking}), 200


@dropoff_bp.route("/staff/<int:booking_id>/verify", methods=["POST"])
@roles_required("centre_staff")
def verify_dropoff(booking_id):
    staff = query_one("SELECT * FROM centre_staff WHERE user_id = %s AND is_active = TRUE", (g.current_user["id"],))
    if not staff:
        return jsonify({"error": "Collection centre staff profile not found."}), 404
    booking = query_one(
        "SELECT * FROM dropoff_bookings WHERE id = %s AND centre_id = %s",
        (booking_id, staff["centre_id"]),
    )
    if not booking:
        return jsonify({"error": "Drop-off booking not found for your centre."}), 404
    if booking["status"] == "Recycling Completed":
        return jsonify({"error": "This drop-off booking has already been verified."}), 400
    data = request.get_json(silent=True) or {}
    try:
        actual_weight = float(data["actual_weight_kg"])
        final_value = float(data.get("final_assessed_value", booking["estimated_minimum_value"]))
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "Valid actual weight and final assessed value are required."}), 400
    if actual_weight <= 0 or final_value < 0:
        return jsonify({"error": "Weight must be positive and assessed value cannot be negative."}), 400

    with db_cursor(commit=True) as (cursor, _):
        cursor.execute(
            """
            INSERT INTO dropoff_verifications
            (dropoff_id, staff_id, actual_weight_kg, final_assessed_value, accepted_items,
             rejected_items, adjustment_explanation)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                booking_id,
                g.current_user["id"],
                actual_weight,
                final_value,
                (data.get("accepted_items") or "").strip(),
                (data.get("rejected_items") or "").strip(),
                (data.get("adjustment_explanation") or "").strip(),
            ),
        )
        cursor.execute(
            """
            UPDATE dropoff_bookings
            SET status = 'Recycling Completed',
                actual_collected_weight_kg = %s,
                final_assessed_value = %s
            WHERE id = %s
            """,
            (actual_weight, final_value, booking_id),
        )
    create_notification(
        booking["user_id"],
        "Drop-Off Verified",
        f"Your drop-off {booking['booking_code']} was verified and the waste was received.",
        notif_type="collection_completion",
    )
    return jsonify({"message": "Drop-off waste received and verified."}), 200


@dropoff_bp.route("/staff/bookings", methods=["GET"])
@roles_required("centre_staff")
def staff_bookings():
    staff = query_one("SELECT * FROM centre_staff WHERE user_id = %s AND is_active = TRUE", (g.current_user["id"],))
    if not staff:
        return jsonify({"error": "Collection centre staff profile not found."}), 404
    bookings = query_all(
        """
        SELECT db.*, u.full_name AS customer_name, u.phone AS customer_phone
        FROM dropoff_bookings db
        JOIN users u ON u.id = db.user_id
        WHERE db.centre_id = %s
        ORDER BY db.pickup_date ASC, db.created_at DESC
        """,
        (staff["centre_id"],),
    )
    return jsonify({"bookings": bookings}), 200
