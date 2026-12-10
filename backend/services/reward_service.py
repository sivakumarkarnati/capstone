from app.db import db_cursor, query_all, query_one
from models.constants import BADGE_DEFINITIONS, REWARD_CATALOG
from services.notification_service import create_notification


def get_user_points_summary(user_id):
    row = query_one(
        """
        SELECT
            COALESCE(SUM(CASE WHEN transaction_type IN ('earned', 'bonus') AND status = 'credited' THEN points ELSE 0 END), 0) AS earned_points,
            COALESCE(SUM(CASE WHEN transaction_type = 'redeemed' AND status = 'redeemed' THEN points ELSE 0 END), 0) AS redeemed_points
        FROM rewards
        WHERE user_id = %s
        """,
        (user_id,),
    ) or {}
    earned = int(row["earned_points"] or 0)
    redeemed = int(row["redeemed_points"] or 0)
    return {
        "total_earned": earned,
        "total_redeemed": redeemed,
        "available_points": max(0, earned - redeemed),
    }


def compute_user_badges(user_id):
    stats = query_one(
        """
        SELECT
            COUNT(CASE WHEN status = 'Recycling Completed' THEN 1 END) AS completed_pickups,
            COALESCE(SUM(CASE WHEN status = 'Recycling Completed' THEN COALESCE(actual_collected_weight_kg, estimated_total_weight_kg) ELSE 0 END), 0) AS recycled_kg
        FROM pickup_bookings
        WHERE user_id = %s
        """,
        (user_id,),
    ) or {}
    pts = get_user_points_summary(user_id)
    metrics = {
        "completed_pickups": int(stats["completed_pickups"] or 0),
        "recycled_kg": float(stats["recycled_kg"] or 0),
        "total_earned_points": pts["total_earned"],
    }

    badges = []
    for badge in BADGE_DEFINITIONS:
        # pyrefly: ignore[bad-index]
        current_val = metrics[badge["metric"]]
        # pyrefly: ignore[unsupported-operation]
        unlocked = current_val >= badge["threshold"]
        badges.append(
            {
                **badge,
                "unlocked": unlocked,
                "current_value": round(current_val, 2),
                # pyrefly: ignore[unsupported-operation]
                "progress_pct": min(100, round((current_val / badge["threshold"]) * 100)) if badge["threshold"] else 100,
            }
        )
    return badges


def credit_points_for_verified_booking(booking_id):
    """
    Award EcoPoints ONLY after a booking is verified as 'Recycling Completed'.
    Idempotent: skips if points_credited is already TRUE.
    """
    with db_cursor(commit=True) as (cursor, _):
        cursor.execute(
            """
            SELECT id, booking_code, user_id, status, actual_collected_weight_kg,
                   estimated_total_weight_kg, points_credited
            FROM pickup_bookings
            WHERE id = %s
            FOR UPDATE
            """,
            (booking_id,),
        )
        booking = cursor.fetchone()
        if not booking:
            raise ValueError("Booking not found.")
        if booking["status"] != "Recycling Completed":
            return 0
        if booking["points_credited"]:
            return 0

        cursor.execute(
            """
            SELECT pi.approx_weight_kg, wc.points_per_kg
            FROM pickup_items pi
            JOIN waste_categories wc ON wc.id = pi.category_id
            WHERE pi.booking_id = %s
            """,
            (booking_id,),
        )
        items = cursor.fetchall()
        est_sum = sum(float(item["approx_weight_kg"] or 0) for item in items)
        actual_weight = float(
            booking["actual_collected_weight_kg"]
            if booking["actual_collected_weight_kg"] is not None
            else booking["estimated_total_weight_kg"]
        )

        if items and est_sum > 0:
            weighted_rate = sum(
                (float(item["approx_weight_kg"] or 0) / est_sum) * int(item["points_per_kg"] or 25)
                for item in items
            )
        else:
            weighted_rate = 30

        # pyrefly: ignore[unnecessary-type-conversion]
        points = max(25, int(round(actual_weight * weighted_rate)))

        cursor.execute(
            """
            UPDATE pickup_bookings
            SET points_awarded = %s, points_credited = TRUE
            WHERE id = %s
            """,
            (points, booking_id),
        )
        cursor.execute(
            """
            INSERT INTO rewards (user_id, booking_id, transaction_type, points, description, status)
            VALUES (%s, %s, 'earned', %s, %s, 'credited')
            """,
            (
                booking["user_id"],
                booking_id,
                points,
                f"Verified recycling for booking {booking['booking_code']} ({actual_weight:.2f} kg)",
            ),
        )

    create_notification(
        booking["user_id"],
        "Reward Points Credited",
        f"{points} EcoPoints have been credited for verified recycling of booking {booking['booking_code']}.",
        notif_type="points_credited",
        booking_id=booking_id,
    )
    return points


def redeem_reward_item(user_id, catalog_id):
    item = next((r for r in REWARD_CATALOG if r["id"] == catalog_id), None)
    if not item:
        raise ValueError("Selected reward item does not exist.")

    cost = int(item["points_cost"])
    with db_cursor(commit=True) as (cursor, _):
        cursor.execute(
            """
            SELECT
                COALESCE(SUM(CASE WHEN transaction_type IN ('earned', 'bonus') AND status = 'credited' THEN points ELSE 0 END), 0) AS earned_points,
                COALESCE(SUM(CASE WHEN transaction_type = 'redeemed' AND status = 'redeemed' THEN points ELSE 0 END), 0) AS redeemed_points
            FROM rewards
            WHERE user_id = %s
            FOR UPDATE
            """,
            (user_id,),
        )
        row = cursor.fetchone()
        # pyrefly: ignore[unsupported-operation]
        balance = int(row["earned_points"] or 0) - int(row["redeemed_points"] or 0)
        if balance < cost:
            raise ValueError(f"Insufficient EcoPoints. You need {cost} points, but have {max(0, balance)}.")

        cursor.execute(
            """
            INSERT INTO rewards (user_id, booking_id, transaction_type, points, description, reward_item, status)
            VALUES (%s, NULL, 'redeemed', %s, %s, %s, 'redeemed')
            """,
            (user_id, cost, f"Redeemed for {item['title']}", item["title"]),
        )
        reward_id = cursor.lastrowid

    create_notification(
        user_id,
        "Reward Redeemed Successfully",
        f"You redeemed {cost} EcoPoints for '{item['title']}'.",
        notif_type="system",
    )
    return {
        "reward_id": reward_id,
        "item": item,
        "summary": get_user_points_summary(user_id),
    }


def get_monthly_leaderboard(limit=10):
    rows = query_all(
        """
        SELECT
            u.id AS user_id,
            u.full_name,
            COALESCE(rw.monthly_points, 0) AS monthly_points,
            COALESCE(rw.lifetime_points, 0) AS lifetime_points,
            COALESCE(bk.completed_pickups, 0) AS completed_pickups,
            COALESCE(bk.total_kg, 0) AS total_kg
        FROM users u
        LEFT JOIN (
            SELECT
                user_id,
                SUM(CASE WHEN transaction_type IN ('earned', 'bonus')
                    AND status = 'credited'
                    AND MONTH(created_at) = MONTH(CURRENT_DATE())
                    AND YEAR(created_at) = YEAR(CURRENT_DATE())
                    THEN points ELSE 0 END) AS monthly_points,
                SUM(CASE WHEN transaction_type IN ('earned', 'bonus')
                    AND status = 'credited'
                    THEN points ELSE 0 END) AS lifetime_points
            FROM rewards
            GROUP BY user_id
        ) rw ON rw.user_id = u.id
        LEFT JOIN (
            SELECT
                user_id,
                COUNT(CASE WHEN status = 'Recycling Completed' THEN 1 END) AS completed_pickups,
                SUM(CASE WHEN status = 'Recycling Completed'
                    THEN COALESCE(actual_collected_weight_kg, estimated_total_weight_kg) ELSE 0 END) AS total_kg
            FROM pickup_bookings
            GROUP BY user_id
        ) bk ON bk.user_id = u.id
        WHERE u.role = 'user' AND u.is_active = TRUE
          AND (COALESCE(rw.lifetime_points, 0) > 0 OR COALESCE(bk.completed_pickups, 0) > 0)
        ORDER BY monthly_points DESC, lifetime_points DESC
        LIMIT %s
        """,
        (limit,),
    )
    return [
        {
            "rank": idx + 1,
            "user_id": row["user_id"],
            "full_name": row["full_name"],
            "monthly_points": int(row["monthly_points"] or 0),
            "lifetime_points": int(row["lifetime_points"] or 0),
            "completed_pickups": int(row["completed_pickups"] or 0),
            "total_kg": round(float(row["total_kg"] or 0), 2),
        }
        for idx, row in enumerate(rows)
    ]
