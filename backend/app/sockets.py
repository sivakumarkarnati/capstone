# pyrefly: ignore[untyped-import]
from flask_socketio import SocketIO, join_room
from flask import request
from middleware.auth_middleware import decode_token
from app.db import query_one

socketio = SocketIO(cors_allowed_origins="*", async_mode="threading")


@socketio.on("join_tracking")
def join_tracking(data):
    try:
        payload_data = data or {}
        token = payload_data.get("token", "")
        payload = decode_token(token)
        user_id = int(payload["sub"])
        booking_id = int(payload_data["booking_id"])
    except Exception:
        return
    user = query_one("SELECT id, role FROM users WHERE id = %s AND is_active = TRUE", (user_id,))
    booking = query_one("SELECT id, user_id FROM pickup_bookings WHERE id = %s", (booking_id,))
    if not user or not booking:
        return
    is_owner = user["role"] == "user" and booking["user_id"] == user_id
    is_privileged = user["role"] in ("admin", "partner")
    if is_owner or is_privileged:
        join_room(f"booking-{booking_id}")
