from datetime import datetime, timezone
import secrets
from app.db import db_cursor, query_all, query_one
from models.constants import BOOKING_TRACKING_STEPS
from services.notification_service import create_notification
from services.reward_service import credit_points_for_verified_booking


def _generate_unique_booking_code(cursor):
    now = datetime.now(timezone.utc)
    year = now.year
    for _ in range(10):
        suffix = secrets.randbelow(9000) + 1000
        code = f"EW-{year}-{suffix}"
        cursor.execute("SELECT id FROM pickup_bookings WHERE booking_code = %s", (code,))
        if not cursor.fetchone():
            return code
    return f"EW-{year}-{int(now.timestamp()) % 100000}"


def create_booking(user_id, payload, items):
    """Create a pickup booking, its items, initial status history, and notification."""
    if not items:
        raise ValueError("At least one electronic waste item is required.")

    total_weight = sum(float(item["approx_weight_kg"]) for item in items)
    if total_weight <= 0:
        raise ValueError("Approximate weight must be greater than 0 kg.")

    with db_cursor(commit=True) as (cursor, _):
        booking_code = _generate_unique_booking_code(cursor)
        cursor.execute(
            """
            INSERT INTO pickup_bookings (
                booking_code, user_id, address_id, pickup_address_snapshot,
                city, pin_code, pickup_date, time_slot, instructions,
                status, estimated_total_weight_kg, estimated_pickup_date
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'Booking Submitted', %s, %s)
            """,
            (
                booking_code,
                user_id,
                payload.get("address_id"),
                payload["pickup_address_snapshot"],
                payload["city"],
                payload["pin_code"],
                payload["pickup_date"],
                payload["time_slot"],
                payload.get("instructions") or "",
                round(total_weight, 2),
                payload["pickup_date"],
            ),
        )
        booking_id = cursor.lastrowid

        for item in items:
            cursor.execute(
                """
                INSERT INTO pickup_items (
                    booking_id, category_id, product_type, product_name,
                    quantity, approx_weight_kg, image_url
                ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    booking_id,
                    int(item["category_id"]),
                    item["product_type"],
                    item["product_name"],
                    int(item["quantity"]),
                    round(float(item["approx_weight_kg"]), 2),
                    item.get("image_url"),
                ),
            )

        cursor.execute(
            """
            INSERT INTO pickup_status_history (booking_id, status, remarks, updated_by)
            VALUES (%s, 'Booking Submitted', %s, %s)
            """,
            (booking_id, "Pickup request submitted by customer.", user_id),
        )

    create_notification(
        user_id,
        "Booking Submitted Successfully",
        f"Your e-waste pickup booking {booking_code} for {payload['pickup_date']} ({payload['time_slot']}) has been received.",
        notif_type="booking_confirmation",
        booking_id=booking_id,
    )
    return get_booking_detail(booking_id)


def get_booking_detail(booking_id_or_code):
    is_numeric = str(booking_id_or_code).isdigit()
    booking = query_one(
        """
        SELECT
            pb.*,
            u.full_name AS customer_name,
            u.email AS customer_email,
            u.phone AS customer_phone,
            pa.id AS assignment_id,
            pa.assignment_status,
            pa.assigned_at,
            pa.accepted_at,
            pa.completed_at,
            pa.agent_notes,
            ag.id AS agent_id,
            ag.vehicle_number,
            agu.full_name AS agent_name,
            agu.phone AS agent_phone,
            rp.organization_name AS partner_organization
        FROM pickup_bookings pb
        JOIN users u ON u.id = pb.user_id
        LEFT JOIN pickup_assignments pa ON pa.booking_id = pb.id
        LEFT JOIN pickup_agents ag ON ag.id = pa.agent_id
        LEFT JOIN users agu ON agu.id = ag.user_id
        LEFT JOIN recycling_partners rp ON rp.id = ag.partner_id
        WHERE (%s AND pb.id = %s) OR (NOT %s AND pb.booking_code = %s)
        """,
        (
            is_numeric,
            int(booking_id_or_code) if is_numeric else None,
            is_numeric,
            str(booking_id_or_code),
        ),
    )
    if not booking:
        return None

    items = query_all(
        """
        SELECT pi.*, wc.name AS category_name, wc.points_per_kg
        FROM pickup_items pi
        JOIN waste_categories wc ON wc.id = pi.category_id
        WHERE pi.booking_id = %s
        ORDER BY pi.id ASC
        """,
        (booking["id"],),
    )

    history = query_all(
        """
        SELECT psh.*, u.full_name AS updated_by_name, u.role AS updated_by_role
        FROM pickup_status_history psh
        LEFT JOIN users u ON u.id = psh.updated_by
        WHERE psh.booking_id = %s
        ORDER BY psh.created_at ASC, psh.id ASC
        """,
        (booking["id"],),
    )

    history_by_status = {row["status"]: row for row in history}
    current_status = booking["status"]
    current_index = BOOKING_TRACKING_STEPS.index(current_status) if current_status in BOOKING_TRACKING_STEPS else -1

    timeline = []
    for idx, step in enumerate(BOOKING_TRACKING_STEPS):
        hist = history_by_status.get(step)
        completed = current_index >= idx and current_index != -1
        timeline.append(
            {
                "step": step,
                "order": idx + 1,
                "completed": completed,
                "is_current": step == current_status,
                "timestamp": (
                    hist["created_at"].isoformat()
                    if hist and hasattr(hist.get("created_at"), "isoformat")
                    else (hist.get("created_at") if hist else None)
                ),
                "remarks": hist["remarks"] if hist else None,
            }
        )

    booking["items"] = items
    booking["status_history"] = history
    booking["timeline"] = timeline
    return booking


def update_booking_status(
    booking_id,
    new_status,
    actor_id,
    remarks="",
    actual_weight_kg=None,
    collection_proof_url=None,
):
    booking = query_one("SELECT * FROM pickup_bookings WHERE id = %s", (booking_id,))
    if not booking:
        raise ValueError("Booking not found.")

    with db_cursor(commit=True) as (cursor, _):
        cursor.execute(
            """
            UPDATE pickup_bookings
            SET status = %s,
                actual_collected_weight_kg = COALESCE(%s, actual_collected_weight_kg),
                collection_proof_url = COALESCE(%s, collection_proof_url)
            WHERE id = %s
            """,
            (
                new_status,
                round(float(actual_weight_kg), 2) if actual_weight_kg is not None else None,
                collection_proof_url or None,
                booking_id,
            ),
        )

        cursor.execute(
            """
            INSERT INTO pickup_status_history (booking_id, status, remarks, updated_by)
            VALUES (%s, %s, %s, %s)
            """,
            (booking_id, new_status, remarks or f"Status updated to {new_status}.", actor_id),
        )

        if new_status == "Pickup in Progress":
            cursor.execute(
                "UPDATE pickup_assignments SET assignment_status = 'in_progress' WHERE booking_id = %s",
                (booking_id,),
            )
        elif new_status in ("Waste Collected", "Sent for Recycling", "Recycling Completed"):
            cursor.execute(
                """
                UPDATE pickup_assignments
                SET assignment_status = 'completed',
                    completed_at = COALESCE(completed_at, NOW())
                WHERE booking_id = %s
                """,
                (booking_id,),
            )

    notif_map = {
        "Booking Confirmed": ("pickup_approval", "Pickup Request Approved", f"Your booking {booking['booking_code']} has been confirmed."),
        "Pickup Agent Assigned": ("agent_assignment", "Pickup Agent Assigned", f"An authorized pickup agent has been assigned to {booking['booking_code']}."),
        "Pickup in Progress": ("pickup_reminder", "Pickup in Progress", f"Our pickup agent is on the way for booking {booking['booking_code']}."),
        "Waste Collected": ("collection_completion", "E-Waste Collected", f"Your e-waste for booking {booking['booking_code']} has been collected."),
        "Sent for Recycling": ("system", "Sent to Authorized Recycler", f"Items from booking {booking['booking_code']} are now at an authorized recycling facility."),
        "Recycling Completed": ("collection_completion", "Recycling Verified & Completed", f"Recycling for {booking['booking_code']} is complete. Thank you for protecting the planet!"),
        "Rejected": ("system", "Booking Update", f"Your booking {booking['booking_code']} was declined. Remarks: {remarks or 'Contact support for details.'}"),
    }
    if new_status in notif_map:
        ntype, title, msg = notif_map[new_status]
        create_notification(booking["user_id"], title, msg, notif_type=ntype, booking_id=booking_id)

    if new_status == "Recycling Completed":
        credit_points_for_verified_booking(booking_id)

    return get_booking_detail(booking_id)
