from flask import Blueprint, g, jsonify
from app.db import execute, query_all, query_one
from middleware.auth_middleware import token_required

notification_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notification_bp.route("", methods=["GET"])
@token_required
def list_notifications():
    uid = g.current_user["id"]
    rows = query_all(
        """
        SELECT n.*, pb.booking_code
        FROM notifications n
        LEFT JOIN pickup_bookings pb ON pb.id = n.booking_id
        WHERE n.user_id = %s
        ORDER BY n.created_at DESC
        LIMIT 30
        """,
        (uid,),
    )
    unread = query_one(
        "SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = %s AND is_read = FALSE",
        (uid,),
    ) or {}
    return jsonify({"notifications": rows, "unread_count": int(unread["cnt"] or 0)}), 200


@notification_bp.route("/<int:notif_id>/read", methods=["PATCH"])
@token_required
def mark_read(notif_id):
    uid = g.current_user["id"]
    execute("UPDATE notifications SET is_read = TRUE WHERE id = %s AND user_id = %s", (notif_id, uid))
    return jsonify({"message": "Notification marked as read."}), 200


@notification_bp.route("/read-all", methods=["PATCH"])
@token_required
def mark_all_read():
    uid = g.current_user["id"]
    execute("UPDATE notifications SET is_read = TRUE WHERE user_id = %s", (uid,))
    return jsonify({"message": "All notifications marked as read."}), 200
