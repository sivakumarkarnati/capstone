import csv
import io
import json
from flask import Blueprint, Response, g, jsonify, request
from app.db import db_cursor, execute, query_all, query_one
from middleware.auth_middleware import roles_required
from models.constants import ALL_BOOKING_STATUSES
from services.booking_service import get_booking_detail, update_booking_status
from services.notification_service import create_notification

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.route("/overview", methods=["GET"])
@roles_required("admin")
def admin_overview():
    users_row = query_one("SELECT COUNT(*) AS total_users FROM users WHERE role = 'user'") or {}
    bookings_row = query_one(
        """
        SELECT
            COUNT(*) AS total_bookings,
            COUNT(CASE WHEN status IN ('Booking Submitted', 'Booking Confirmed', 'Pickup Agent Assigned', 'Pickup in Progress') THEN 1 END) AS pending_bookings,
            COUNT(CASE WHEN status = 'Recycling Completed' THEN 1 END) AS completed_pickups,
            COALESCE(SUM(CASE WHEN status IN ('Waste Collected', 'Sent for Recycling', 'Recycling Completed')
                THEN COALESCE(actual_collected_weight_kg, estimated_total_weight_kg) ELSE 0 END), 0) AS total_ewaste_kg
        FROM pickup_bookings
        """
    ) or {}
    centres_row = query_one(
        """
        SELECT
            COUNT(*) AS total_centres,
            COUNT(CASE WHEN is_verified = TRUE THEN 1 END) AS verified_centres
        FROM recycling_centres
        """
    ) or {}
    complaints_row = query_one("SELECT COUNT(*) AS open_complaints FROM complaints WHERE status IN ('open', 'in_review')") or {}

    monthly_series = query_all(
        """
        SELECT
            DATE_FORMAT(pickup_date, '%Y-%m') AS month_key,
            DATE_FORMAT(pickup_date, '%b %Y') AS month_label,
            COUNT(*) AS bookings_count,
            COALESCE(SUM(COALESCE(actual_collected_weight_kg, estimated_total_weight_kg)), 0) AS collected_kg
        FROM pickup_bookings
        WHERE status NOT IN ('Rejected', 'Cancelled')
        GROUP BY month_key, month_label
        ORDER BY month_key ASC
        LIMIT 12
        """
    )

    category_series = query_all(
        """
        SELECT
            wc.name AS category_name,
            COALESCE(SUM(CASE WHEN pb.id IS NOT NULL THEN pi.approx_weight_kg ELSE 0 END), 0) AS total_kg,
            COALESCE(SUM(CASE WHEN pb.id IS NOT NULL THEN pi.quantity ELSE 0 END), 0) AS total_items
        FROM waste_categories wc
        LEFT JOIN pickup_items pi ON pi.category_id = wc.id
        LEFT JOIN pickup_bookings pb ON pb.id = pi.booking_id AND pb.status NOT IN ('Rejected', 'Cancelled')
        GROUP BY wc.id, wc.name
        ORDER BY total_kg DESC
        """
    )

    total_kg = float(bookings_row["total_ewaste_kg"] or 0)
    return jsonify(
        {
            "stats": {
                "total_users": int(users_row["total_users"] or 0),
                "total_bookings": int(bookings_row["total_bookings"] or 0),
                "pending_bookings": int(bookings_row["pending_bookings"] or 0),
                "completed_pickups": int(bookings_row["completed_pickups"] or 0),
                "total_ewaste_kg": round(total_kg, 2),
                "co2_saved_kg": round(total_kg * 1.44, 2),
                "verified_centres": int(centres_row["verified_centres"] or 0),
                "open_complaints": int(complaints_row["open_complaints"] or 0),
            },
            "monthly_series": [
                {
                    "month": row["month_label"],
                    "bookings": int(row["bookings_count"] or 0),
                    "collected_kg": round(float(row["collected_kg"] or 0), 2),
                }
                for row in monthly_series
            ],
            "category_series": [
                {
                    "category": row["category_name"],
                    "total_kg": round(float(row["total_kg"] or 0), 2),
                    "total_items": int(row["total_items"] or 0),
                }
                for row in category_series
            ],
        }
    ), 200


@admin_bp.route("/users", methods=["GET"])
@roles_required("admin")
def list_users():
    role_filter = (request.args.get("role") or "").strip()
    sql = """
        SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at,
               COUNT(pb.id) AS total_bookings
        FROM users u
        LEFT JOIN pickup_bookings pb ON pb.user_id = u.id
    """
    params = []
    if role_filter:
        sql += " WHERE u.role = %s"
        params.append(role_filter)
    sql += " GROUP BY u.id ORDER BY u.created_at DESC"
    users = query_all(sql, tuple(params))
    return jsonify({"users": users}), 200


@admin_bp.route("/users/<int:user_id>", methods=["PATCH"])
@roles_required("admin")
def update_user_account(user_id):
    if user_id == g.current_user["id"]:
        return jsonify({"error": "You cannot deactivate your own admin account."}), 400

    user = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}
    is_active = bool(data.get("is_active", user["is_active"]))
    execute("UPDATE users SET is_active = %s WHERE id = %s", (is_active, user_id))
    updated = query_one(
        "SELECT id, full_name, email, phone, role, is_active, created_at FROM users WHERE id = %s",
        (user_id,),
    )
    return jsonify({"message": "User account updated.", "user": updated}), 200


@admin_bp.route("/bookings", methods=["GET"])
@roles_required("admin")
def list_all_bookings():
    status = (request.args.get("status") or "").strip()
    sql = """
        SELECT pb.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
               pa.agent_id, agu.full_name AS agent_name
        FROM pickup_bookings pb
        JOIN users u ON u.id = pb.user_id
        LEFT JOIN pickup_assignments pa ON pa.booking_id = pb.id
        LEFT JOIN pickup_agents ag ON ag.id = pa.agent_id
        LEFT JOIN users agu ON agu.id = ag.user_id
    """
    params = []
    if status:
        sql += " WHERE pb.status = %s"
        params.append(status)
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


@admin_bp.route("/bookings/<int:booking_id>/decision", methods=["POST"])
@roles_required("admin")
def approve_or_reject_booking(booking_id):
    data = request.get_json(silent=True) or {}
    decision = (data.get("decision") or "").strip().lower()
    remarks = (data.get("remarks") or "").strip()

    if decision not in ("approve", "reject"):
        return jsonify({"error": "Decision must be 'approve' or 'reject'."}), 400

    booking = query_one("SELECT id, status FROM pickup_bookings WHERE id = %s", (booking_id,))
    if not booking:
        return jsonify({"error": "Booking not found."}), 404
    if booking["status"] in ("Recycling Completed", "Cancelled"):
        return jsonify({"error": f"Cannot modify a booking that is already '{booking['status']}'."}), 400

    new_status = "Booking Confirmed" if decision == "approve" else "Rejected"
    updated = update_booking_status(
        booking_id,
        new_status,
        g.current_user["id"],
        remarks=remarks or ("Approved by admin." if decision == "approve" else "Rejected by admin."),
    )
    return jsonify({"message": f"Booking marked as {new_status}.", "booking": updated}), 200


@admin_bp.route("/bookings/<int:booking_id>/assign-agent", methods=["POST"])
@roles_required("admin")
def assign_pickup_agent(booking_id):
    data = request.get_json(silent=True) or {}
    try:
        agent_id = int(data["agent_id"])
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "Valid agent_id is required."}), 400

    booking = query_one("SELECT * FROM pickup_bookings WHERE id = %s", (booking_id,))
    if not booking:
        return jsonify({"error": "Booking not found."}), 404
    if booking["status"] in ("Rejected", "Cancelled", "Recycling Completed"):
        return jsonify({"error": f"Cannot assign an agent to a '{booking['status']}' booking."}), 400

    agent = query_one(
        """
        SELECT ag.*, u.full_name AS agent_name
        FROM pickup_agents ag
        JOIN users u ON u.id = ag.user_id
        WHERE ag.id = %s
        """,
        (agent_id,),
    )
    if not agent:
        return jsonify({"error": "Pickup agent not found."}), 404

    with db_cursor(commit=True) as (cursor, _):
        cursor.execute("SELECT id FROM pickup_assignments WHERE booking_id = %s", (booking_id,))
        existing = cursor.fetchone()
        if existing:
            cursor.execute(
                """
                UPDATE pickup_assignments
                SET agent_id = %s, assigned_by = %s, assignment_status = 'assigned', assigned_at = NOW()
                WHERE booking_id = %s
                """,
                (agent_id, g.current_user["id"], booking_id),
            )
        else:
            cursor.execute(
                """
                INSERT INTO pickup_assignments (booking_id, agent_id, assigned_by, assignment_status)
                VALUES (%s, %s, %s, 'assigned')
                """,
                (booking_id, agent_id, g.current_user["id"]),
            )

    updated = update_booking_status(
        booking_id,
        "Pickup Agent Assigned",
        g.current_user["id"],
        remarks=f"Assigned to {agent['agent_name']} ({agent['vehicle_number'] or 'Pickup Fleet'}).",
    )
    create_notification(
        agent["user_id"],
        "New Pickup Assignment",
        f"You have been assigned pickup {booking['booking_code']} in {booking['city']} ({booking['pickup_date']}).",
        notif_type="agent_assignment",
        booking_id=booking_id,
    )
    return jsonify({"message": f"Assigned to {agent['agent_name']}.", "booking": updated}), 200


@admin_bp.route("/bookings/<int:booking_id>/status", methods=["PATCH"])
@roles_required("admin")
def admin_update_status(booking_id):
    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").strip()
    remarks = (data.get("remarks") or "").strip()
    actual_weight = data.get("actual_collected_weight_kg")

    if new_status not in ALL_BOOKING_STATUSES:
        return jsonify({"error": "Invalid booking status."}), 400

    if actual_weight not in (None, ""):
        try:
            actual_weight = float(actual_weight)
        except ValueError:
            return jsonify({"error": "Invalid weight value."}), 400
    else:
        actual_weight = None

    try:
        updated = update_booking_status(
            booking_id,
            new_status,
            g.current_user["id"],
            remarks=remarks,
            actual_weight_kg=actual_weight,
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 404
    return jsonify({"message": f"Booking status updated to '{new_status}'.", "booking": updated}), 200


@admin_bp.route("/agents", methods=["GET"])
@roles_required("admin")
def list_agents():
    agents = query_all(
        """
        SELECT ag.*, u.full_name, u.email, u.phone, rp.organization_name, rp.verification_status
        FROM pickup_agents ag
        JOIN users u ON u.id = ag.user_id
        LEFT JOIN recycling_partners rp ON rp.id = ag.partner_id
        WHERE u.is_active = TRUE
        ORDER BY ag.is_verified DESC, u.full_name ASC
        """
    )
    return jsonify({"agents": agents}), 200


@admin_bp.route("/partners", methods=["GET"])
@roles_required("admin")
def list_partners():
    partners = query_all(
        """
        SELECT rp.*, u.full_name, u.email, u.is_active
        FROM recycling_partners rp
        JOIN users u ON u.id = rp.user_id
        ORDER BY rp.created_at DESC
        """
    )
    return jsonify({"partners": partners}), 200


@admin_bp.route("/partners/<int:partner_id>/verify", methods=["PATCH"])
@roles_required("admin")
def verify_partner(partner_id):
    data = request.get_json(silent=True) or {}
    status = (data.get("verification_status") or "").strip().lower()
    if status not in ("verified", "rejected", "pending"):
        return jsonify({"error": "Invalid verification status."}), 400

    partner = query_one("SELECT * FROM recycling_partners WHERE id = %s", (partner_id,))
    if not partner:
        return jsonify({"error": "Partner not found."}), 404

    with db_cursor(commit=True) as (cursor, _):
        cursor.execute(
            """
            UPDATE recycling_partners
            SET verification_status = %s,
                verified_by = %s,
                verified_at = CASE WHEN %s = 'verified' THEN NOW() ELSE NULL END
            WHERE id = %s
            """,
            (status, g.current_user["id"], status, partner_id),
        )
        cursor.execute(
            "UPDATE pickup_agents SET is_verified = %s WHERE partner_id = %s",
            (status == "verified", partner_id),
        )

    create_notification(
        partner["user_id"],
        f"Partner Verification {status.title()}",
        f"Your recycling partner account ({partner['organization_name']}) status is now '{status}'.",
        notif_type="system",
    )
    updated = query_one("SELECT * FROM recycling_partners WHERE id = %s", (partner_id,))
    return jsonify({"message": f"Partner status updated to {status}.", "partner": updated}), 200


@admin_bp.route("/centres", methods=["GET", "POST"])
@roles_required("admin")
def manage_centres():
    if request.method == "GET":
        rows = query_all(
            """
            SELECT rc.*, rp.organization_name AS partner_name
            FROM recycling_centres rc
            LEFT JOIN recycling_partners rp ON rp.id = rc.partner_id
            ORDER BY rc.created_at DESC
            """
        )
        for row in rows:
            try:
                row["accepted_categories"] = json.loads(row["accepted_categories"]) if row["accepted_categories"] else []
            except Exception:
                row["accepted_categories"] = []
            row["latitude"] = float(row["latitude"])
            row["longitude"] = float(row["longitude"])
            row["is_verified"] = bool(row["is_verified"])
        return jsonify({"centres": rows}), 200

    data = request.get_json(silent=True) or {}
    required_fields = ["name", "address", "city", "state", "pin_code", "latitude", "longitude", "contact_number"]
    for field in required_fields:
        if not str(data.get(field, "")).strip():
            return jsonify({"error": f"Field '{field}' is required."}), 400

    try:
        latitude = float(data["latitude"])
        longitude = float(data["longitude"])
    except (TypeError, ValueError):
        return jsonify({"error": "Latitude and longitude must be valid numbers."}), 400
    if not (-90 <= latitude <= 90) or not (-180 <= longitude <= 180):
        return jsonify({"error": "Latitude must be between -90 and 90, and longitude between -180 and 180."}), 400

    cats = data.get("accepted_categories") or ["Computers and laptops", "Mobile phones and tablets"]
    if isinstance(cats, str):
        cats = [c.strip() for c in cats.split(",") if c.strip()]

    cid = execute(
        """
        INSERT INTO recycling_centres (
            partner_id, name, address, city, state, pin_code,
            latitude, longitude, contact_number, email,
            accepted_categories, operating_hours, is_verified
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """,
        (
            data.get("partner_id") or None,
            data["name"].strip(),
            data["address"].strip(),
            data["city"].strip(),
            data["state"].strip(),
            data["pin_code"].strip(),
            latitude,
            longitude,
            data["contact_number"].strip(),
            (data.get("email") or "").strip() or None,
            json.dumps(cats),
            (data.get("operating_hours") or "Mon-Sat: 9:00 AM - 6:00 PM").strip(),
            bool(data.get("is_verified", True)),
        ),
    )
    created = query_one("SELECT * FROM recycling_centres WHERE id = %s", (cid,))
    return jsonify({"message": "Recycling centre added.", "centre": created}), 201


@admin_bp.route("/centres/<int:centre_id>", methods=["PATCH", "DELETE"])
@roles_required("admin")
def update_or_delete_centre(centre_id):
    centre = query_one("SELECT * FROM recycling_centres WHERE id = %s", (centre_id,))
    if not centre:
        return jsonify({"error": "Recycling centre not found."}), 404

    if request.method == "DELETE":
        execute("DELETE FROM recycling_centres WHERE id = %s", (centre_id,))
        return jsonify({"message": "Recycling centre deleted."}), 200

    data = request.get_json(silent=True) or {}
    is_verified = bool(data.get("is_verified", centre["is_verified"]))
    execute(
        """
        UPDATE recycling_centres
        SET name = %s, address = %s, city = %s, state = %s, pin_code = %s,
            contact_number = %s, operating_hours = %s, is_verified = %s
        WHERE id = %s
        """,
        (
            (data.get("name") or centre["name"]).strip(),
            (data.get("address") or centre["address"]).strip(),
            (data.get("city") or centre["city"]).strip(),
            (data.get("state") or centre["state"]).strip(),
            (data.get("pin_code") or centre["pin_code"]).strip(),
            (data.get("contact_number") or centre["contact_number"]).strip(),
            (data.get("operating_hours") or centre["operating_hours"]).strip(),
            is_verified,
            centre_id,
        ),
    )
    updated = query_one("SELECT * FROM recycling_centres WHERE id = %s", (centre_id,))
    return jsonify({"message": "Recycling centre updated.", "centre": updated}), 200


@admin_bp.route("/complaints", methods=["GET"])
@roles_required("admin")
def list_complaints():
    rows = query_all(
        """
        SELECT c.*, u.full_name AS customer_name, u.email AS customer_email, pb.booking_code
        FROM complaints c
        JOIN users u ON u.id = c.user_id
        LEFT JOIN pickup_bookings pb ON pb.id = c.booking_id
        ORDER BY FIELD(c.status, 'open', 'in_review', 'resolved', 'closed'), c.created_at DESC
        """
    )
    return jsonify({"complaints": rows}), 200


@admin_bp.route("/complaints/<int:complaint_id>", methods=["PATCH"])
@roles_required("admin")
def update_complaint(complaint_id):
    data = request.get_json(silent=True) or {}
    status = (data.get("status") or "in_review").strip().lower()
    admin_response = (data.get("admin_response") or "").strip()

    if status not in ("open", "in_review", "resolved", "closed"):
        return jsonify({"error": "Invalid complaint status."}), 400

    complaint = query_one("SELECT * FROM complaints WHERE id = %s", (complaint_id,))
    if not complaint:
        return jsonify({"error": "Complaint not found."}), 404

    execute(
        """
        UPDATE complaints
        SET status = %s, admin_response = %s, resolved_by = %s
        WHERE id = %s
        """,
        (status, admin_response or complaint["admin_response"], g.current_user["id"], complaint_id),
    )
    create_notification(
        complaint["user_id"],
        "Support Ticket Updated",
        f"Your support ticket '{complaint['subject']}' is now marked '{status}'.",
        notif_type="system",
        booking_id=complaint["booking_id"],
    )
    updated = query_one("SELECT * FROM complaints WHERE id = %s", (complaint_id,))
    return jsonify({"message": "Complaint updated.", "complaint": updated}), 200


@admin_bp.route("/reports/export", methods=["GET"])
@roles_required("admin")
def export_report_csv():
    rows = query_all(
        """
        SELECT pb.booking_code, u.full_name AS customer, pb.city, pb.pin_code,
               pb.pickup_date, pb.status, pb.estimated_total_weight_kg,
               pb.actual_collected_weight_kg, pb.points_awarded
        FROM pickup_bookings pb
        JOIN users u ON u.id = pb.user_id
        ORDER BY pb.created_at DESC
        """
    )
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Booking Code",
            "Customer",
            "City",
            "PIN Code",
            "Pickup Date",
            "Status",
            "Estimated Weight (kg)",
            "Actual Weight (kg)",
            "EcoPoints Awarded",
        ]
    )
    for row in rows:
        writer.writerow(
            [
                row["booking_code"],
                row["customer"],
                row["city"],
                row["pin_code"],
                str(row["pickup_date"]),
                row["status"],
                row["estimated_total_weight_kg"],
                row["actual_collected_weight_kg"] or "",
                row["points_awarded"],
            ]
        )

    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=ewaste_collection_report.csv"},
    )


@admin_bp.route("/prices", methods=["GET"])
@roles_required("admin")
def list_prices():
    rows = query_all(
        """
        SELECT wc.id AS category_id, wc.name AS category_name, wc.is_active AS category_active,
               ep.id AS price_id, ep.minimum_rate_per_kg, ep.maximum_indicative_rate_per_kg,
               ep.is_active AS price_active, ep.effective_from, ep.effective_to
        FROM waste_categories wc
        LEFT JOIN e_waste_prices ep
          ON ep.category_id = wc.id AND ep.is_active = TRUE
        ORDER BY wc.id ASC
        """
    )
    return jsonify({"prices": rows}), 200


@admin_bp.route("/prices/<int:category_id>", methods=["PUT"])
@roles_required("admin")
def update_price(category_id):
    category = query_one("SELECT id, name FROM waste_categories WHERE id = %s", (category_id,))
    if not category:
        return jsonify({"error": "E-waste category not found."}), 404
    data = request.get_json(silent=True) or {}
    try:
        minimum = float(data["minimum_rate_per_kg"])
        maximum = float(data.get("maximum_indicative_rate_per_kg", minimum))
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "Valid minimum and maximum rates are required."}), 400
    if minimum < 0 or maximum < minimum:
        return jsonify({"error": "Minimum rate cannot be negative and maximum must not be below minimum."}), 400

    execute(
        "UPDATE e_waste_prices SET is_active = FALSE, effective_to = NOW() WHERE category_id = %s AND is_active = TRUE",
        (category_id,),
    )
    execute(
        """
        INSERT INTO e_waste_prices
        (category_id, minimum_rate_per_kg, maximum_indicative_rate_per_kg, is_active, updated_by)
        VALUES (%s, %s, %s, TRUE, %s)
        """,
        (category_id, minimum, maximum, g.current_user["id"]),
    )
    if "is_active" in data:
        execute(
            "UPDATE waste_categories SET is_active = %s WHERE id = %s",
            (bool(data["is_active"]), category_id),
        )
    return jsonify({"message": f"Price updated for {category['name']}."}), 200
