from datetime import datetime, timezone
from flask import Blueprint, g, jsonify, request
from app.db import execute, query_all, query_one
from middleware.auth_middleware import roles_required
from services.booking_service import get_booking_detail, update_booking_status
from services.file_service import save_uploaded_image
from services.notification_service import create_notification
from app.sockets import socketio

partner_bp = Blueprint("partner", __name__, url_prefix="/api/partner")

PARTNER_ALLOWED_STATUSES = {"Pickup in Progress", "Waste Collected", "Sent for Recycling"}


def _get_agent_profile(user_id):
    return query_one(
        """
        SELECT ag.*, rp.organization_name, rp.license_number, rp.verification_status
        FROM pickup_agents ag
        LEFT JOIN recycling_partners rp ON rp.id = ag.partner_id
        WHERE ag.user_id = %s
        """,
        (user_id,),
    )


@partner_bp.route("/dashboard", methods=["GET"])
@roles_required("partner")
def partner_dashboard():
    agent = _get_agent_profile(g.current_user["id"])
    if not agent:
        return jsonify({"error": "Pickup agent profile not found."}), 404

    stats = query_one(
        """
        SELECT
            COUNT(*) AS total_assigned,
            COUNT(CASE WHEN pb.status IN ('Pickup Agent Assigned', 'Pickup in Progress') THEN 1 END) AS active_pickups,
            COUNT(CASE WHEN pb.status IN ('Waste Collected', 'Sent for Recycling', 'Recycling Completed') THEN 1 END) AS completed_collections,
            COALESCE(SUM(CASE WHEN pb.actual_collected_weight_kg IS NOT NULL
                THEN pb.actual_collected_weight_kg ELSE 0 END), 0) AS total_collected_kg
        FROM pickup_assignments pa
        JOIN pickup_bookings pb ON pb.id = pa.booking_id
        WHERE pa.agent_id = %s
        """,
        (agent["id"],),
    ) or {}
    return jsonify(
        {
            "agent": agent,
            "stats": {
                "total_assigned": int(stats["total_assigned"] or 0),
                "active_pickups": int(stats["active_pickups"] or 0),
                "completed_collections": int(stats["completed_collections"] or 0),
                "total_collected_kg": round(float(stats["total_collected_kg"] or 0), 2),
            },
        }
    ), 200


@partner_bp.route("/assignments", methods=["GET"])
@roles_required("partner")
def list_assignments():
    agent = _get_agent_profile(g.current_user["id"])
    if not agent:
        return jsonify({"error": "Pickup agent profile not found."}), 404

    scope = request.args.get("scope", "all")
    rows = query_all(
        """
        SELECT
            pb.*,
            u.full_name AS customer_name,
            u.phone AS customer_phone,
            u.email AS customer_email,
            pa.id AS assignment_id,
            pa.assignment_status,
            pa.assigned_at,
            pa.accepted_at,
            pa.completed_at,
            pa.agent_notes
        FROM pickup_assignments pa
        JOIN pickup_bookings pb ON pb.id = pa.booking_id
        JOIN users u ON u.id = pb.user_id
        WHERE pa.agent_id = %s
        ORDER BY pa.assigned_at DESC
        """,
        (agent["id"],),
    )

    for row in rows:
        row["items"] = query_all(
            """
            SELECT pi.*, wc.name AS category_name
            FROM pickup_items pi
            JOIN waste_categories wc ON wc.id = pi.category_id
            WHERE pi.booking_id = %s
            """,
            (row["id"],),
        )

    if scope == "active":
        rows = [r for r in rows if r["status"] in ("Pickup Agent Assigned", "Pickup in Progress", "Waste Collected")]
    elif scope == "history":
        rows = [r for r in rows if r["status"] in ("Waste Collected", "Sent for Recycling", "Recycling Completed")]

    return jsonify({"assignments": rows, "agent": agent}), 200


@partner_bp.route("/assignments/<int:booking_id>/accept", methods=["POST"])
@roles_required("partner")
def accept_assignment(booking_id):
    agent = _get_agent_profile(g.current_user["id"])
    if not agent:
        return jsonify({"error": "Pickup agent profile not found."}), 404

    assignment = query_one(
        "SELECT * FROM pickup_assignments WHERE booking_id = %s AND agent_id = %s",
        (booking_id, agent["id"]),
    )
    if not assignment:
        return jsonify({"error": "Assignment not found for your account."}), 404

    execute(
        """
        UPDATE pickup_assignments
        SET assignment_status = 'accepted', accepted_at = COALESCE(accepted_at, NOW())
        WHERE id = %s
        """,
        (assignment["id"],),
    )
    booking = get_booking_detail(booking_id)
    if not booking:
        return jsonify({"error": "Booking not found."}), 404
    create_notification(
        booking["user_id"],
        "Pickup Agent Accepted Assignment",
        f"{g.current_user['full_name']} has accepted your pickup {booking['booking_code']} and will arrive on {booking['pickup_date']}.",
        notif_type="agent_assignment",
        booking_id=booking_id,
    )
    return jsonify({"message": "Pickup assignment accepted.", "booking": booking}), 200


@partner_bp.route("/assignments/<int:booking_id>/status", methods=["POST"])
@roles_required("partner")
def update_assignment_status(booking_id):
    agent = _get_agent_profile(g.current_user["id"])
    if not agent:
        return jsonify({"error": "Pickup agent profile not found."}), 404

    assignment = query_one(
        "SELECT * FROM pickup_assignments WHERE booking_id = %s AND agent_id = %s",
        (booking_id, agent["id"]),
    )
    if not assignment:
        return jsonify({"error": "Assignment not found for your account."}), 404

    if request.content_type and "multipart/form-data" in request.content_type:
        new_status = (request.form.get("status") or "").strip()
        remarks = (request.form.get("remarks") or "").strip()
        weight_raw = request.form.get("actual_collected_weight_kg")
        proof_file = request.files.get("proof_image")
    else:
        data = request.get_json(silent=True) or {}
        new_status = (data.get("status") or "").strip()
        remarks = (data.get("remarks") or "").strip()
        weight_raw = data.get("actual_collected_weight_kg")
        proof_file = None

    if new_status not in PARTNER_ALLOWED_STATUSES:
        return jsonify({"error": f"Allowed partner statuses: {', '.join(sorted(PARTNER_ALLOWED_STATUSES))}"}), 400

    actual_weight = None
    if weight_raw not in (None, ""):
        try:
            actual_weight = float(weight_raw)
            if actual_weight <= 0:
                return jsonify({"error": "Actual collected weight must be greater than 0 kg."}), 400
        except ValueError:
            return jsonify({"error": "Invalid collected weight value."}), 400

    if new_status == "Waste Collected" and actual_weight is None:
        booking_curr = query_one("SELECT actual_collected_weight_kg FROM pickup_bookings WHERE id = %s", (booking_id,))
        if not booking_curr or booking_curr["actual_collected_weight_kg"] is None:
            return jsonify({"error": "Please enter the actual collected weight (kg) when marking waste as collected."}), 400

    proof_url = None
    if proof_file and proof_file.filename:
        try:
            proof_url = save_uploaded_image(proof_file, subfolder="proofs")
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

    if remarks:
        execute("UPDATE pickup_assignments SET agent_notes = %s WHERE id = %s", (remarks, assignment["id"]))

    updated = update_booking_status(
        booking_id,
        new_status,
        g.current_user["id"],
        remarks=remarks or f"Updated by pickup agent to {new_status}.",
        actual_weight_kg=actual_weight,
        collection_proof_url=proof_url,
    )
    return jsonify({"message": f"Pickup status updated to '{new_status}'.", "booking": updated}), 200


@partner_bp.route("/assignments/<int:booking_id>/tracking/start", methods=["POST"])
@roles_required("partner")
def start_tracking(booking_id):
    agent = _get_agent_profile(g.current_user["id"])
    if not agent:
        return jsonify({"error": "Pickup agent profile not found."}), 404
    assignment = query_one(
        "SELECT * FROM pickup_assignments WHERE booking_id = %s AND agent_id = %s",
        (booking_id, agent["id"]),
    )
    if not assignment:
        return jsonify({"error": "Assignment not found for your account."}), 404
    execute(
        """
        INSERT INTO tracking_sessions (booking_id, agent_id, started_at, is_active)
        VALUES (%s, %s, NOW(), TRUE)
        ON DUPLICATE KEY UPDATE started_at = COALESCE(started_at, NOW()), ended_at = NULL, is_active = TRUE
        """,
        (booking_id, agent["id"]),
    )
    return jsonify({"message": "Live pickup tracking started."}), 200


@partner_bp.route("/assignments/<int:booking_id>/location", methods=["POST"])
@roles_required("partner")
def update_location(booking_id):
    agent = _get_agent_profile(g.current_user["id"])
    if not agent:
        return jsonify({"error": "Pickup agent profile not found."}), 404
    assignment = query_one(
        "SELECT * FROM pickup_assignments WHERE booking_id = %s AND agent_id = %s",
        (booking_id, agent["id"]),
    )
    if not assignment:
        return jsonify({"error": "Assignment not found for your account."}), 404
    session = query_one(
        "SELECT * FROM tracking_sessions WHERE booking_id = %s AND agent_id = %s AND is_active = TRUE",
        (booking_id, agent["id"]),
    )
    if not session:
        return jsonify({"error": "Start live tracking before sending GPS coordinates."}), 409
    data = request.get_json(silent=True) or {}
    try:
        latitude = float(data["latitude"])
        longitude = float(data["longitude"])
        accuracy = float(data.get("accuracy_meters", 0) or 0)
        heading = float(data["heading"]) if data.get("heading") is not None else None
        speed = float(data["speed_kmh"]) if data.get("speed_kmh") is not None else None
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "Valid latitude and longitude are required."}), 400
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return jsonify({"error": "GPS coordinates are outside valid ranges."}), 400
    execute(
        """
        INSERT INTO agent_locations
        (agent_id, booking_id, latitude, longitude, accuracy_meters, heading, speed_kmh)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        (agent["id"], booking_id, latitude, longitude, accuracy, heading, speed),
    )
    socketio.emit(
        "agent_location",
        {
            "booking_id": booking_id,
            "latitude": latitude,
            "longitude": longitude,
            "accuracy_meters": accuracy,
            "recorded_at": datetime.now(timezone.utc).isoformat(),
        },
        to=f"booking-{booking_id}",
    )
    return jsonify({"message": "Agent location updated.", "latitude": latitude, "longitude": longitude}), 200


@partner_bp.route("/assignments/<int:booking_id>/tracking/stop", methods=["POST"])
@roles_required("partner")
def stop_tracking(booking_id):
    agent = _get_agent_profile(g.current_user["id"])
    if not agent:
        return jsonify({"error": "Pickup agent profile not found."}), 404
    execute(
        "UPDATE tracking_sessions SET is_active = FALSE, ended_at = NOW() WHERE booking_id = %s AND agent_id = %s",
        (booking_id, agent["id"]),
    )
    return jsonify({"message": "Live pickup tracking stopped."}), 200
