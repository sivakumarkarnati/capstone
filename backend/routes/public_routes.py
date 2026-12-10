from flask import Blueprint, jsonify
from app.db import query_all, query_one

public_bp = Blueprint("public", __name__, url_prefix="/api")


@public_bp.route("/health", methods=["GET"])
def health_check():
    try:
        query_one("SELECT 1 AS ok")
        return jsonify({"status": "healthy", "database": "connected"}), 200
    except Exception as exc:
        return jsonify({"status": "degraded", "database": "disconnected", "error": str(exc)}), 500


@public_bp.route("/public/categories", methods=["GET"])
def list_categories():
    categories = query_all(
        """
        SELECT wc.id, wc.name, wc.slug, wc.description, wc.points_per_kg,
               wc.icon_name, wc.sample_products, wc.safe_disposal_guide,
               ep.minimum_rate_per_kg, ep.maximum_indicative_rate_per_kg
        FROM waste_categories wc
        LEFT JOIN e_waste_prices ep ON ep.category_id = wc.id AND ep.is_active = TRUE
        WHERE wc.is_active = TRUE
        ORDER BY wc.id ASC
        """
    )
    return jsonify({"categories": categories}), 200


@public_bp.route("/public/home-data", methods=["GET"])
def home_data():
    stats = query_one(
        """
        SELECT
            COALESCE(SUM(CASE WHEN status = 'Recycling Completed'
                THEN COALESCE(actual_collected_weight_kg, estimated_total_weight_kg) ELSE 0 END), 0) AS total_kg_recycled,
            COUNT(CASE WHEN status = 'Recycling Completed' THEN 1 END) AS completed_pickups,
            COUNT(*) AS total_bookings
        FROM pickup_bookings
        """
    ) or {}
    centre_count = query_one("SELECT COUNT(*) AS cnt FROM recycling_centres WHERE is_verified = TRUE") or {}
    user_count = query_one("SELECT COUNT(*) AS cnt FROM users WHERE role = 'user' AND is_active = TRUE") or {}
    categories = query_all(
        """
        SELECT wc.id, wc.name, wc.slug, wc.description, wc.points_per_kg,
               wc.icon_name, wc.sample_products, wc.safe_disposal_guide,
               ep.minimum_rate_per_kg, ep.maximum_indicative_rate_per_kg
        FROM waste_categories wc
        LEFT JOIN e_waste_prices ep ON ep.category_id = wc.id AND ep.is_active = TRUE
        WHERE wc.is_active = TRUE
        ORDER BY wc.id ASC
        """
    )
    testimonials = query_all(
        """
        SELECT f.id, f.rating, f.comment, f.created_at, u.full_name
        FROM feedback f
        JOIN users u ON u.id = f.user_id
        WHERE f.is_featured = TRUE
        ORDER BY f.created_at DESC
        LIMIT 6
        """
    )

    recycled_kg = float(stats["total_kg_recycled"] or 0)
    co2_saved_kg = round(recycled_kg * 1.44, 1)

    return jsonify(
        {
            "stats": {
                "total_kg_recycled": round(recycled_kg, 2),
                "co2_prevented_kg": co2_saved_kg,
                "completed_pickups": int(stats["completed_pickups"] or 0),
                "verified_centres": int(centre_count["cnt"] or 0),
                "registered_users": int(user_count["cnt"] or 0),
            },
            "categories": categories,
            "testimonials": testimonials,
        }
    ), 200
