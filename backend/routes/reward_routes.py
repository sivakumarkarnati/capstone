from flask import Blueprint, g, jsonify, request
from app.db import query_all
from middleware.auth_middleware import token_required
from models.constants import REWARD_CATALOG
from services.reward_service import (
    compute_user_badges,
    get_monthly_leaderboard,
    get_user_points_summary,
    redeem_reward_item,
)

reward_bp = Blueprint("rewards", __name__, url_prefix="/api/rewards")


@reward_bp.route("/summary", methods=["GET"])
@token_required
def rewards_summary():
    uid = g.current_user["id"]
    summary = get_user_points_summary(uid)
    badges = compute_user_badges(uid)
    history = query_all(
        """
        SELECT r.*, pb.booking_code
        FROM rewards r
        LEFT JOIN pickup_bookings pb ON pb.id = r.booking_id
        WHERE r.user_id = %s
        ORDER BY r.created_at DESC
        """,
        (uid,),
    )
    leaderboard = get_monthly_leaderboard(limit=10)

    return jsonify(
        {
            "summary": summary,
            "badges": badges,
            "catalog": REWARD_CATALOG,
            "history": history,
            "leaderboard": leaderboard,
        }
    ), 200


@reward_bp.route("/redeem", methods=["POST"])
@token_required
def redeem_reward():
    data = request.get_json(silent=True) or {}
    catalog_id = (data.get("catalog_id") or "").strip()
    if not catalog_id:
        return jsonify({"error": "Please select a reward item to redeem."}), 400

    try:
        result = redeem_reward_item(g.current_user["id"], catalog_id)
        return jsonify({"message": "Reward redeemed successfully!", **result}), 200
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400


@reward_bp.route("/leaderboard", methods=["GET"])
def leaderboard():
    return jsonify({"leaderboard": get_monthly_leaderboard(limit=10)}), 200
