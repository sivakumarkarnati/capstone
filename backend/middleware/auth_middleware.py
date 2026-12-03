from datetime import datetime, timezone
from functools import wraps
from flask import g, jsonify, request
import jwt
from app.config import Config
from app.db import query_one


def create_access_token(user):
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user["id"]),
        "email": user["email"],
        "role": user["role"],
        "iat": now,
        "exp": now + Config.JWT_EXPIRATION_DELTA,
    }
    return jwt.encode(payload, Config.JWT_SECRET_KEY, algorithm="HS256")


def decode_token(token):
    return jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=["HS256"])


def _extract_bearer_token():
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1].strip()
    return None


def token_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            return jsonify({"error": "Authentication required. Please sign in."}), 401
        try:
            payload = decode_token(token)
            user_id = int(payload["sub"])
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please sign in again."}), 401
        except (jwt.InvalidTokenError, KeyError, ValueError):
            return jsonify({"error": "Invalid authentication token."}), 401

        user = query_one(
            "SELECT id, full_name, email, phone, role, is_active, avatar_url, created_at FROM users WHERE id = %s",
            (user_id,),
        )
        if not user:
            return jsonify({"error": "User account not found."}), 401
        if not user["is_active"]:
            return jsonify({"error": "This account has been deactivated. Contact support."}), 403

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def roles_required(*allowed_roles):
    def decorator(fn):
        @wraps(fn)
        @token_required
        def wrapper(*args, **kwargs):
            if g.current_user["role"] not in allowed_roles:
                return jsonify({"error": "Access denied. Insufficient permissions."}), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def optional_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        g.current_user = None
        token = _extract_bearer_token()
        if token:
            try:
                payload = decode_token(token)
                user = query_one(
                    "SELECT id, full_name, email, phone, role, is_active FROM users WHERE id = %s",
                    (int(payload["sub"]),),
                )
                if user and user["is_active"]:
                    g.current_user = user
            except Exception:
                g.current_user = None
        return fn(*args, **kwargs)

    return wrapper
