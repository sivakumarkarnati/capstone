from datetime import datetime, timedelta, timezone
import re
import secrets
from flask import Blueprint, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash
from app.db import db_cursor, execute, query_one
from middleware.auth_middleware import create_access_token, token_required
from services.notification_service import create_notification

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _serialize_user(user):
    return {
        "id": user["id"],
        "full_name": user["full_name"],
        "email": user["email"],
        "phone": user["phone"],
        "role": user["role"],
        "is_active": bool(user["is_active"]),
        "avatar_url": user.get("avatar_url"),
        "created_at": (
            user["created_at"].isoformat()
            if hasattr(user.get("created_at"), "isoformat")
            else user.get("created_at")
        ),
    }


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip()
    password = data.get("password") or ""
    requested_role = (data.get("role") or "user").strip().lower()

    if len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if not EMAIL_REGEX.match(email):
        return jsonify({"error": "Please enter a valid email address."}), 400
    if len(phone) < 7:
        return jsonify({"error": "Please enter a valid contact phone number."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400

    # Prevent unauthorized admin creation via public registration
    if requested_role not in ("user", "partner"):
        return jsonify({"error": "Invalid registration role. Only 'user' or 'partner' accounts can register."}), 403

    existing = query_one("SELECT id FROM users WHERE email = %s", (email,))
    if existing:
        return jsonify({"error": "An account with this email already exists."}), 409

    password_hash = generate_password_hash(password, method="pbkdf2:sha256")

    with db_cursor(commit=True) as (cursor, _):
        cursor.execute(
            """
            INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
            VALUES (%s, %s, %s, %s, %s, TRUE)
            """,
            (full_name, email, phone, password_hash, requested_role),
        )
        user_id = cursor.lastrowid

        if requested_role == "partner":
            org_name = (data.get("organization_name") or f"{full_name} Recycling Services").strip()
            license_no = (data.get("license_number") or f"PENDING-{user_id}-{secrets.token_hex(2).upper()}").strip()
            city = (data.get("city") or "Bengaluru").strip()
            pin_code = (data.get("pin_code") or "560001").strip()
            cursor.execute(
                """
                INSERT INTO recycling_partners (user_id, organization_name, license_number, contact_phone, city, pin_code, verification_status)
                VALUES (%s, %s, %s, %s, %s, %s, 'pending')
                """,
                (user_id, org_name, license_no, phone, city, pin_code),
            )
            partner_id = cursor.lastrowid
            cursor.execute(
                """
                INSERT INTO pickup_agents (user_id, partner_id, vehicle_number, service_city, service_pin_codes, availability_status, is_verified)
                VALUES (%s, %s, %s, %s, %s, 'available', FALSE)
                """,
                (user_id, partner_id, (data.get("vehicle_number") or "TBD").strip(), city, pin_code),
            )

    user = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
    create_notification(
        user_id,
        "Welcome to EcoCycle E-Waste Platform",
        "Your account is ready. Book a doorstep pickup or locate an authorized recycling centre anytime.",
        notif_type="system",
    )

    token = create_access_token(user)
    return jsonify({"message": "Registration successful.", "token": token, "user": _serialize_user(user)}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = query_one("SELECT * FROM users WHERE email = %s", (email,))
    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    if not user["is_active"]:
        return jsonify({"error": "Your account is deactivated. Please contact the administrator."}), 403

    token = create_access_token(user)
    return jsonify({"message": "Login successful.", "token": token, "user": _serialize_user(user)}), 200


@auth_bp.route("/logout", methods=["POST"])
@token_required
def logout():
    # Stateless JWT logout acknowledgment; frontend clears stored token.
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    if not EMAIL_REGEX.match(email):
        return jsonify({"error": "Please enter a valid email address."}), 400

    user = query_one("SELECT id, email FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify(
            {
                "message": "If an account with that email exists, a password reset token has been generated.",
            }
        ), 200

    reset_token = secrets.token_hex(4).upper()
    expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(minutes=30)
    execute(
        "UPDATE users SET reset_token = %s, reset_token_expires_at = %s WHERE id = %s",
        (reset_token, expires_at, user["id"]),
    )

    return jsonify(
        {
            "message": "Password reset code generated. Enter this code within 30 minutes to set a new password.",
            "demo_reset_code": reset_token,
        }
    ), 200


@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    reset_code = (data.get("reset_code") or "").strip().upper()
    new_password = data.get("new_password") or ""

    if not email or not reset_code or len(new_password) < 6:
        return jsonify({"error": "Valid email, reset code, and a password of at least 6 characters are required."}), 400

    user = query_one("SELECT id, reset_token, reset_token_expires_at FROM users WHERE email = %s", (email,))
    if not user or not user["reset_token"] or user["reset_token"] != reset_code:
        return jsonify({"error": "Invalid reset code or email."}), 400

    if user["reset_token_expires_at"] and user["reset_token_expires_at"] < datetime.now(timezone.utc).replace(tzinfo=None):
        return jsonify({"error": "Reset code has expired. Please request a new one."}), 400

    new_hash = generate_password_hash(new_password, method="pbkdf2:sha256")
    execute(
        "UPDATE users SET password_hash = %s, reset_token = NULL, reset_token_expires_at = NULL WHERE id = %s",
        (new_hash, user["id"]),
    )
    return jsonify({"message": "Password updated successfully. You can now log in."}), 200


@auth_bp.route("/me", methods=["GET"])
@token_required
def current_user():
    return jsonify({"user": _serialize_user(g.current_user)}), 200
