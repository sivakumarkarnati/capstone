from datetime import datetime
import json
from flask import Blueprint, g, jsonify, request
from app.db import query_all, query_one
from middleware.auth_middleware import optional_auth, token_required
from models.constants import TIME_SLOTS
from services.booking_service import create_booking, get_booking_detail, update_booking_status
from services.file_service import save_uploaded_image

booking_bp = Blueprint("bookings", __name__, url_prefix="/api/bookings")


@booking_bp.route("", methods=["GET"])
@token_required
def list_my_bookings():
    uid = g.current_user["id"]
    status_filter = request.args.get("status", "").strip()
    sql = """
        SELECT
            pb.*,
            agu.full_name AS agent_name,
            ag.vehicle_number
        FROM pickup_bookings pb
        LEFT JOIN pickup_assignments pa ON pa.booking_id = pb.id
        LEFT JOIN pickup_agents ag ON ag.id = pa.agent_id
        LEFT JOIN users agu ON agu.id = ag.user_id
        WHERE pb.user_id = %s
    """
    params = [uid]
    if status_filter:
        sql += " AND pb.status = %s"
        params.append(status_filter)
    sql += " ORDER BY pb.created_at DESC"

    bookings = query_all(sql, tuple(params))
    for booking in bookings:
        booking["items"] = query_all(
            """
            SELECT pi.*, wc.name AS category_name
            FROM pickup_items pi
            JOIN waste_categories wc ON wc.id = pi.category_id
            WHERE pi.booking_id = %s
            """,
            (booking["id"],),
        )
    return jsonify({"bookings": bookings}), 200


@booking_bp.route("", methods=["POST"])
@token_required
def submit_booking():
    uid = g.current_user["id"]

    if request.content_type and "multipart/form-data" in request.content_type:
        form = request.form
        data = {
            "address_id": form.get("address_id") or None,
            "pickup_address": form.get("pickup_address", ""),
            "city": form.get("city", ""),
            "pin_code": form.get("pin_code", ""),
            "pickup_date": form.get("pickup_date", ""),
            "time_slot": form.get("time_slot", ""),
            "instructions": form.get("instructions", ""),
        }
        items_raw = form.get("items")
        if items_raw:
            try:
                items = json.loads(items_raw)
            except json.JSONDecodeError:
                return jsonify({"error": "Invalid items JSON format."}), 400
        else:
            items = [
                {
                    "category_id": form.get("category_id"),
                    "product_type": form.get("product_type", ""),
                    "product_name": form.get("product_name", ""),
                    "quantity": form.get("quantity", 1),
                    "approx_weight_kg": form.get("approx_weight_kg", 0),
                }
            ]

        uploaded_files = request.files.getlist("images") or ([] if "image" not in request.files else [request.files["image"]])
        saved_urls = []
        try:
            for f in uploaded_files:
                if f and f.filename:
                    saved_urls.append(save_uploaded_image(f, subfolder="products"))
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        for idx, item in enumerate(items):
            if idx < len(saved_urls):
                item["image_url"] = saved_urls[idx]
            elif saved_urls and not item.get("image_url"):
                item["image_url"] = saved_urls[0]
    else:
        data = request.get_json(silent=True) or {}
        items = data.get("items")
        if not items and data.get("category_id"):
            items = [
                {
                    "category_id": data.get("category_id"),
                    "product_type": data.get("product_type", ""),
                    "product_name": data.get("product_name", ""),
                    "quantity": data.get("quantity", 1),
                    "approx_weight_kg": data.get("approx_weight_kg", 0),
                    "image_url": data.get("image_url"),
                }
            ]

    # Resolve saved address if address_id was selected
    address_id = data.get("address_id")
    pickup_address_snapshot = (data.get("pickup_address") or "").strip()
    city = (data.get("city") or "").strip()
    pin_code = (data.get("pin_code") or "").strip()

    if address_id not in (None, ""):
        try:
            address_id = int(address_id)
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid address_id."}), 400
        addr = query_one("SELECT * FROM user_addresses WHERE id = %s AND user_id = %s", (address_id, uid))
        if not addr:
            return jsonify({"error": "Selected saved address not found."}), 404
        if not pickup_address_snapshot:
            parts = [addr["address_line1"], addr.get("address_line2"), addr["city"], addr["state"], addr["pin_code"]]
            pickup_address_snapshot = ", ".join(p for p in parts if p)
        city = city or addr["city"]
        pin_code = pin_code or addr["pin_code"]
    else:
        address_id = None

    pickup_date = (data.get("pickup_date") or "").strip()
    time_slot = (data.get("time_slot") or "").strip()

    if not pickup_address_snapshot or not city or len(pin_code) < 5:
        return jsonify({"error": "Pickup address, city, and valid PIN code are required."}), 400
    if not pickup_date or not time_slot:
        return jsonify({"error": "Pickup date and preferred time slot are required."}), 400
    try:
        datetime.strptime(pickup_date, "%Y-%m-%d")
    except ValueError:
        return jsonify({"error": "Pickup date must be in YYYY-MM-DD format."}), 400
    if time_slot not in TIME_SLOTS:
        return jsonify({"error": "Please select a valid pickup time slot."}), 400
    if not items:
        return jsonify({"error": "Please add at least one electronic waste item."}), 400

    validated_items = []
    for item in items:
        try:
            raw_cat = item.get("category_id")
            if raw_cat is None:
                raise ValueError("Missing category_id")
            category_id = int(raw_cat)
            # pyrefly: ignore[bad-argument-type]
            quantity = int(item.get("quantity", 1))
            # pyrefly: ignore[bad-argument-type]
            weight = float(item.get("approx_weight_kg", 0))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid category, quantity, or weight for an item."}), 400

        cat = query_one("SELECT id FROM waste_categories WHERE id = %s AND is_active = TRUE", (category_id,))
        if not cat:
            return jsonify({"error": "Selected waste category does not exist."}), 400

        # pyrefly: ignore[missing-attribute]
        product_type = (item.get("product_type") or "").strip()
        # pyrefly: ignore[missing-attribute]
        product_name = (item.get("product_name") or "").strip()
        if not product_type or not product_name:
            return jsonify({"error": "Product type and product name are required for every item."}), 400
        if quantity < 1 or weight <= 0:
            return jsonify({"error": "Quantity must be at least 1 and approximate weight must be greater than 0 kg."}), 400

        validated_items.append(
            {
                "category_id": category_id,
                "product_type": product_type,
                "product_name": product_name,
                "quantity": quantity,
                "approx_weight_kg": weight,
                "image_url": item.get("image_url"),
            }
        )

    booking = create_booking(
        uid,
        {
            "address_id": address_id if address_id else None,
            "pickup_address_snapshot": pickup_address_snapshot,
            "city": city,
            "pin_code": pin_code,
            "pickup_date": pickup_date,
            "time_slot": time_slot,
            "instructions": (data.get("instructions") or "").strip(),
        },
        validated_items,
    )
    if not booking:
        return jsonify({"error": "Failed to load created booking."}), 500
    return jsonify({"message": f"Pickup booked successfully! Booking ID: {booking['booking_code']}", "booking": booking}), 201


@booking_bp.route("/<int:booking_id>", methods=["GET"])
@token_required
def get_booking(booking_id):
    booking = get_booking_detail(booking_id)
    if not booking:
        return jsonify({"error": "Booking not found."}), 404

    user = g.current_user
    if user["role"] == "user" and booking["user_id"] != user["id"]:
        return jsonify({"error": "Access denied."}), 403
    if user["role"] == "partner":
        agent = query_one("SELECT id FROM pickup_agents WHERE user_id = %s", (user["id"],))
        if not agent or booking.get("agent_id") != agent["id"]:
            return jsonify({"error": "Access denied."}), 403

    return jsonify({"booking": booking}), 200


@booking_bp.route("/<int:booking_id>/cancel", methods=["POST"])
@token_required
def cancel_booking(booking_id):
    booking = query_one("SELECT * FROM pickup_bookings WHERE id = %s AND user_id = %s", (booking_id, g.current_user["id"]))
    if not booking:
        return jsonify({"error": "Booking not found."}), 404

    if booking["status"] not in ("Booking Submitted", "Booking Confirmed"):
        return jsonify({"error": "Only submitted or confirmed bookings can be cancelled before pickup begins."}), 400

    updated = update_booking_status(booking_id, "Cancelled", g.current_user["id"], remarks="Cancelled by customer.")
    return jsonify({"message": "Booking cancelled successfully.", "booking": updated}), 200


@booking_bp.route("/track/<string:booking_code>", methods=["GET"])
@optional_auth
def track_booking(booking_code):
    code = booking_code.strip().upper()
    booking = get_booking_detail(code)
    if not booking:
        return jsonify({"error": f"No booking found with Booking ID '{code}'."}), 404

    # Redact private contact info for unauthenticated or non-owner queries
    user = g.current_user
    is_privileged = user and (user["role"] in ("admin", "partner") or user["id"] == booking["user_id"])
    if not is_privileged:
        booking["customer_email"] = None
        booking["customer_phone"] = None
        booking["pickup_address_snapshot"] = f"{booking['city']} - {booking['pin_code']}"

    location = query_one(
        """
        SELECT latitude, longitude, accuracy_meters, heading, speed_kmh, recorded_at
        FROM agent_locations
        WHERE booking_id = %s
        ORDER BY recorded_at DESC
        LIMIT 1
        """,
        (booking["id"],),
    )
    session = query_one(
        "SELECT is_active, started_at, ended_at FROM tracking_sessions WHERE booking_id = %s",
        (booking["id"],),
    )
    booking["live_location"] = location
    booking["tracking_session"] = session

    return jsonify({"booking": booking}), 200
