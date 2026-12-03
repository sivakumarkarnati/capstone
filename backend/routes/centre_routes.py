import json
from flask import Blueprint, jsonify, request
from app.db import query_all

centre_bp = Blueprint("centres", __name__, url_prefix="/api/centres")


def _format_centre(row):
    try:
        categories = json.loads(row["accepted_categories"]) if row.get("accepted_categories") else []
    except Exception:
        categories = [c.strip() for c in str(row.get("accepted_categories", "")).split(",") if c.strip()]

    lat = float(row["latitude"])
    lng = float(row["longitude"])
    return {
        **row,
        "latitude": lat,
        "longitude": lng,
        "is_verified": bool(row["is_verified"]),
        "accepted_categories": categories,
        "navigation_url": f"https://www.google.com/maps/dir/?api=1&destination={lat},{lng}",
    }


@centre_bp.route("", methods=["GET"])
def list_verified_centres():
    """Return ONLY verified authorized recycling centres, filterable by city, pin_code, category, or keyword."""
    q = (request.args.get("q") or "").strip()
    city = (request.args.get("city") or "").strip()
    pin_code = (request.args.get("pin_code") or "").strip()
    category = (request.args.get("category") or "").strip()

    sql = """
        SELECT rc.*, rp.organization_name AS partner_name
        FROM recycling_centres rc
        LEFT JOIN recycling_partners rp ON rp.id = rc.partner_id
        WHERE rc.is_verified = TRUE
    """
    params = []

    if city:
        sql += " AND LOWER(rc.city) LIKE %s"
        params.append(f"%{city.lower()}%")
    if pin_code:
        sql += " AND rc.pin_code LIKE %s"
        params.append(f"%{pin_code}%")
    if q:
        sql += " AND (LOWER(rc.city) LIKE %s OR rc.pin_code LIKE %s OR LOWER(rc.name) LIKE %s OR LOWER(rc.address) LIKE %s)"
        like_q = f"%{q.lower()}%"
        params.extend([like_q, f"%{q}%", like_q, like_q])

    sql += " ORDER BY rc.city ASC, rc.name ASC"
    rows = query_all(sql, tuple(params))

    centres = [_format_centre(row) for row in rows]
    if category:
        cat_lower = category.lower()
        centres = [
            c for c in centres if any(cat_lower in item.lower() for item in c["accepted_categories"])
        ]

    return jsonify({"centres": centres, "count": len(centres)}), 200
