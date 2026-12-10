from flask import Blueprint, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash
from app.db import db_cursor, execute, query_all, query_one
from middleware.auth_middleware import token_required
from services.reward_service import get_user_points_summary

user_bp = Blueprint("user", __name__, url_prefix="/api/user")


@user_bp.route("/dashboard", methods=["GET"])
@token_required
def user_dashboard():
    uid = g.current_user["id"]
    summary = query_one(
        """
        SELECT
            COUNT(*) AS total_pickups,
            COUNT(CASE WHEN status NOT IN ('Recycling Completed', 'Rejected', 'Cancelled') THEN 1 END) AS pending_pickups,
            COUNT(CASE WHEN status = 'Recycling Completed' THEN 1 END) AS completed_pickups,
            COALESCE(SUM(CASE WHEN status = 'Recycling Completed'
                THEN COALESCE(actual_collected_weight_kg, estimated_total_weight_kg) ELSE 0 END), 0) AS total_ewaste_kg
        FROM pickup_bookings
        WHERE user_id = %s
        """,
        (uid,),
    ) or {}
    points = get_user_points_summary(uid)

    recent_bookings = query_all(
        """
        SELECT id, booking_code, pickup_date, time_slot, status,
               estimated_total_weight_kg, actual_collected_weight_kg, points_awarded, created_at
        FROM pickup_bookings
        WHERE user_id = %s
        ORDER BY created_at DESC
        LIMIT 5
        """,
        (uid,),
    )
    recent_notifications = query_all(
        """
        SELECT id, booking_id, type, title, message, is_read, created_at
        FROM notifications
        WHERE user_id = %s
        ORDER BY created_at DESC
        LIMIT 6
        """,
        (uid,),
    )

    return jsonify(
        {
            "stats": {
                "total_pickups": int(summary["total_pickups"] or 0),
                "total_ewaste_kg": round(float(summary["total_ewaste_kg"] or 0), 2),
                "pending_pickups": int(summary["pending_pickups"] or 0),
                "completed_pickups": int(summary["completed_pickups"] or 0),
                "reward_points": points["available_points"],
                "total_earned_points": points["total_earned"],
            },
            "recent_bookings": recent_bookings,
            "notifications": recent_notifications,
        }
    ), 200


@user_bp.route("/profile", methods=["GET", "PUT"])
@token_required
def user_profile():
    uid = g.current_user["id"]
    if request.method == "GET":
        user = query_one(
            "SELECT id, full_name, email, phone, role, is_active, avatar_url, created_at FROM users WHERE id = %s",
            (uid,),
        )
        addresses = query_all(
            "SELECT * FROM user_addresses WHERE user_id = %s ORDER BY is_default DESC, created_at DESC",
            (uid,),
        )
        return jsonify({"user": user, "addresses": addresses}), 200

    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    phone = (data.get("phone") or "").strip()
    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""

    if len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if len(phone) < 7:
        return jsonify({"error": "Valid phone number is required."}), 400

    if new_password:
        if len(new_password) < 6:
            return jsonify({"error": "New password must be at least 6 characters."}), 400
        user_row = query_one("SELECT password_hash FROM users WHERE id = %s", (uid,))
        if not user_row or not check_password_hash(user_row["password_hash"], current_password):
            return jsonify({"error": "Current password is incorrect."}), 400
        new_hash = generate_password_hash(new_password, method="pbkdf2:sha256")
        execute(
            "UPDATE users SET full_name = %s, phone = %s, password_hash = %s WHERE id = %s",
            (full_name, phone, new_hash, uid),
        )
    else:
        execute("UPDATE users SET full_name = %s, phone = %s WHERE id = %s", (full_name, phone, uid))

    updated = query_one(
        "SELECT id, full_name, email, phone, role, is_active, avatar_url, created_at FROM users WHERE id = %s",
        (uid,),
    )
    return jsonify({"message": "Profile updated successfully.", "user": updated}), 200


@user_bp.route("/addresses", methods=["GET", "POST"])
@token_required
def user_addresses():
    uid = g.current_user["id"]
    if request.method == "GET":
        rows = query_all(
            "SELECT * FROM user_addresses WHERE user_id = %s ORDER BY is_default DESC, created_at DESC",
            (uid,),
        )
        return jsonify({"addresses": rows}), 200

    data = request.get_json(silent=True) or {}
    label = (data.get("label") or "Home").strip()
    line1 = (data.get("address_line1") or "").strip()
    line2 = (data.get("address_line2") or "").strip()
    city = (data.get("city") or "").strip()
    state = (data.get("state") or "").strip()
    pin_code = (data.get("pin_code") or "").strip()
    is_default = bool(data.get("is_default", False))

    if not line1 or not city or not state or len(pin_code) < 5:
        return jsonify({"error": "Address line 1, city, state, and a valid PIN code are required."}), 400

    with db_cursor(commit=True) as (cursor, _):
        if is_default:
            cursor.execute("UPDATE user_addresses SET is_default = FALSE WHERE user_id = %s", (uid,))
        cursor.execute(
            """
            INSERT INTO user_addresses (user_id, label, address_line1, address_line2, city, state, pin_code, is_default)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (uid, label, line1, line2, city, state, pin_code, is_default),
        )
        addr_id = cursor.lastrowid

    created = query_one("SELECT * FROM user_addresses WHERE id = %s", (addr_id,))
    return jsonify({"message": "Address added successfully.", "address": created}), 201


@user_bp.route("/addresses/<int:address_id>", methods=["PUT", "DELETE"])
@token_required
def manage_address(address_id):
    uid = g.current_user["id"]
    existing = query_one("SELECT * FROM user_addresses WHERE id = %s AND user_id = %s", (address_id, uid))
    if not existing:
        return jsonify({"error": "Address not found."}), 404

    if request.method == "DELETE":
        execute("DELETE FROM user_addresses WHERE id = %s AND user_id = %s", (address_id, uid))
        return jsonify({"message": "Address deleted successfully."}), 200

    data = request.get_json(silent=True) or {}
    is_default = bool(data.get("is_default", existing["is_default"]))
    with db_cursor(commit=True) as (cursor, _):
        if is_default:
            cursor.execute("UPDATE user_addresses SET is_default = FALSE WHERE user_id = %s", (uid,))
        cursor.execute(
            """
            UPDATE user_addresses
            SET label = %s, address_line1 = %s, address_line2 = %s,
                city = %s, state = %s, pin_code = %s, is_default = %s
            WHERE id = %s AND user_id = %s
            """,
            (
                (data.get("label") or existing["label"]).strip(),
                (data.get("address_line1") or existing["address_line1"]).strip(),
                (data.get("address_line2") if data.get("address_line2") is not None else existing["address_line2"] or "").strip(),
                (data.get("city") or existing["city"]).strip(),
                (data.get("state") or existing["state"]).strip(),
                (data.get("pin_code") or existing["pin_code"]).strip(),
                is_default,
                address_id,
                uid,
            ),
        )
    updated = query_one("SELECT * FROM user_addresses WHERE id = %s", (address_id,))
    return jsonify({"message": "Address updated.", "address": updated}), 200
