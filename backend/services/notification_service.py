from app.db import execute


def create_notification(user_id, title, message, notif_type="system", booking_id=None):
    """Persist a notification row for a user."""
    return execute(
        """
        INSERT INTO notifications (user_id, booking_id, type, title, message, is_read)
        VALUES (%s, %s, %s, %s, %s, FALSE)
        """,
        (user_id, booking_id, notif_type, title[:160], message),
    )
