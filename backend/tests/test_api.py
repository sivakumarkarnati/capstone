import io
import os
import sys
from unittest.mock import patch
from PIL import Image
import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app
from middleware.auth_middleware import create_access_token


@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def _sample_image_bytes(width=300, height=200):
    buf = io.BytesIO()
    Image.new("RGB", (width, height), color=(24, 110, 62)).save(buf, format="PNG")
    buf.seek(0)
    return buf


def test_register_blocks_admin_role(client):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Malicious Admin",
            "email": "hack@example.com",
            "phone": "9999999999",
            "password": "Password123",
            "role": "admin",
        },
    )
    assert res.status_code == 403


def test_admin_endpoint_rejects_normal_user(client):
    token = create_access_token({"id": 5, "email": "aarav@example.com", "role": "user"})
    with patch("middleware.auth_middleware.query_one") as mock_user:
        mock_user.return_value = {
            "id": 5,
            "full_name": "Aarav",
            "email": "aarav@example.com",
            "phone": "9845011122",
            "role": "user",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        res = client.get("/api/admin/overview", headers={"Authorization": f"Bearer {token}"})
        assert res.status_code == 403


def test_partner_endpoint_rejects_normal_user(client):
    token = create_access_token({"id": 5, "email": "aarav@example.com", "role": "user"})
    with patch("middleware.auth_middleware.query_one") as mock_user:
        mock_user.return_value = {
            "id": 5,
            "full_name": "Aarav",
            "email": "aarav@example.com",
            "phone": "9845011122",
            "role": "user",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        res = client.get("/api/partner/dashboard", headers={"Authorization": f"Bearer {token}"})
        assert res.status_code == 403


def test_ai_identify_demo_classifier(client):
    with patch("routes.ai_routes.query_one") as mock_cat:
        mock_cat.return_value = {"id": 1, "name": "Computers and laptops", "slug": "computers-and-laptops", "points_per_kg": 40}
        res = client.post(
            "/api/ai/identify",
            data={
                "image": (_sample_image_bytes(), "old_laptop_dell.png"),
                "description": "broken dell laptop keyboard",
            },
            content_type="multipart/form-data",
        )
        assert res.status_code == 200
        body = res.get_json()
        assert body["is_demo_model"] is True
        assert body["identified_category"] == "Computers and laptops"
        assert "Demo" in body["disclaimer"]


def test_centres_only_returns_verified(client):
    with patch("routes.centre_routes.query_all") as mock_centres:
        mock_centres.return_value = [
            {
                "id": 1,
                "name": "GreenGrid Hub",
                "address": "12th Main",
                "city": "Bengaluru",
                "state": "Karnataka",
                "pin_code": "560038",
                "latitude": 12.9718,
                "longitude": 77.6411,
                "contact_number": "+91-80-41234567",
                "accepted_categories": '["Computers and laptops"]',
                "operating_hours": "Mon-Sat: 9-6",
                "is_verified": 1,
            }
        ]
        res = client.get("/api/centres?city=Bengaluru")
        assert res.status_code == 200
        data = res.get_json()
        assert data["count"] == 1
        assert data["centres"][0]["is_verified"] is True
        assert "google.com/maps/dir" in data["centres"][0]["navigation_url"]


def test_booking_rejects_invalid_date_format(client):
    token = create_access_token({"id": 5, "email": "aarav@example.com", "role": "user"})
    with patch("middleware.auth_middleware.query_one") as mock_user:
        mock_user.return_value = {
            "id": 5,
            "full_name": "Aarav",
            "email": "aarav@example.com",
            "phone": "9845011122",
            "role": "user",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        res = client.post(
            "/api/bookings",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "pickup_address": "42 Greenways",
                "city": "Bengaluru",
                "pin_code": "560038",
                "pickup_date": "not-a-date",
                "time_slot": "10:00 AM - 01:00 PM",
                "items": [{"category_id": 1, "product_type": "Laptop", "product_name": "Dell", "quantity": 1, "approx_weight_kg": 2}],
            },
        )
        assert res.status_code == 400
        assert "YYYY-MM-DD" in res.get_json()["error"]


def test_partner_cannot_view_unassigned_booking(client):
    token = create_access_token({"id": 2, "email": "partner@ecorecycle.in", "role": "partner"})
    with patch("middleware.auth_middleware.query_one") as mock_user, \
         patch("routes.booking_routes.get_booking_detail") as mock_detail, \
         patch("routes.booking_routes.query_one") as mock_agent:
        mock_user.return_value = {
            "id": 2,
            "full_name": "Partner",
            "email": "partner@ecorecycle.in",
            "phone": "9876500002",
            "role": "partner",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        mock_detail.return_value = {"id": 7, "user_id": 8, "agent_id": 99}
        mock_agent.return_value = {"id": 1}
        res = client.get("/api/bookings/7", headers={"Authorization": f"Bearer {token}"})
        assert res.status_code == 403


def test_admin_create_centre_rejects_invalid_coordinates(client):
    token = create_access_token({"id": 1, "email": "admin@ecorecycle.in", "role": "admin"})
    with patch("middleware.auth_middleware.query_one") as mock_user:
        mock_user.return_value = {
            "id": 1,
            "full_name": "Admin",
            "email": "admin@ecorecycle.in",
            "phone": "9876500001",
            "role": "admin",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        res = client.post(
            "/api/admin/centres",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "name": "Test Centre",
                "address": "123 Street",
                "city": "Bengaluru",
                "state": "Karnataka",
                "pin_code": "560038",
                "latitude": "invalid",
                "longitude": "77.6",
                "contact_number": "9999999999",
            },
        )
        assert res.status_code == 400


def test_feedback_rejects_invalid_booking_id(client):
    token = create_access_token({"id": 5, "email": "aarav@example.com", "role": "user"})
    with patch("middleware.auth_middleware.query_one") as mock_user:
        mock_user.return_value = {
            "id": 5,
            "full_name": "Aarav",
            "email": "aarav@example.com",
            "phone": "9845011122",
            "role": "user",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        res = client.post(
            "/api/support/feedback",
            headers={"Authorization": f"Bearer {token}"},
            json={"rating": 5, "comment": "Great service!", "booking_id": "abc"},
        )
        assert res.status_code == 400


def test_dropoff_estimate_rejects_non_positive_weight(client):
    token = create_access_token({"id": 5, "email": "aarav@example.com", "role": "user"})
    with patch("middleware.auth_middleware.query_one") as mock_user:
        mock_user.return_value = {
            "id": 5,
            "full_name": "Aarav",
            "email": "aarav@example.com",
            "phone": "9845011122",
            "role": "user",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        res = client.post(
            "/api/dropoff/estimate",
            headers={"Authorization": f"Bearer {token}"},
            json={"items": [{"category_id": 1, "weight_kg": -2}]},
        )
        assert res.status_code == 400


def test_dropoff_create_rejects_invalid_date(client):
    token = create_access_token({"id": 5, "email": "aarav@example.com", "role": "user"})
    with patch("middleware.auth_middleware.query_one") as mock_user, \
         patch("routes.dropoff_routes.query_one") as mock_centre:
        mock_user.return_value = {
            "id": 5,
            "full_name": "Aarav",
            "email": "aarav@example.com",
            "phone": "9845011122",
            "role": "user",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        mock_centre.return_value = {"id": 1, "name": "GreenGrid Hub"}
        res = client.post(
            "/api/dropoff/bookings",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "centre_id": 1,
                "pickup_date": "abcd-ef-gh",
                "time_slot": "09:00 AM - 12:00 PM",
                "items": [{"category_id": 1, "product_name": "Laptop", "quantity": 1, "weight_kg": 2}],
            },
        )
        assert res.status_code == 400
        assert "YYYY-MM-DD" in res.get_json()["error"]


def test_dropoff_staff_endpoint_rejects_normal_user(client):
    token = create_access_token({"id": 5, "email": "aarav@example.com", "role": "user"})
    with patch("middleware.auth_middleware.query_one") as mock_user:
        mock_user.return_value = {
            "id": 5,
            "full_name": "Aarav",
            "email": "aarav@example.com",
            "phone": "9845011122",
            "role": "user",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        res = client.get("/api/dropoff/staff/bookings", headers={"Authorization": f"Bearer {token}"})
        assert res.status_code == 403


def test_partner_location_update_emits_to_booking_room(client):
    token = create_access_token({"id": 2, "email": "partner@ecorecycle.in", "role": "partner"})
    with patch("middleware.auth_middleware.query_one") as mock_user, \
         patch("routes.partner_routes.query_one") as mock_partner_query, \
         patch("routes.partner_routes.execute") as mock_execute, \
         patch("routes.partner_routes.socketio.emit") as mock_emit:
        mock_user.return_value = {
            "id": 2,
            "full_name": "Partner",
            "email": "partner@ecorecycle.in",
            "phone": "9876500002",
            "role": "partner",
            "is_active": True,
            "avatar_url": None,
            "created_at": None,
        }
        mock_partner_query.side_effect = [
            {"id": 1, "user_id": 2},
            {"id": 10, "booking_id": 5, "agent_id": 1},
            {"id": 3, "booking_id": 5, "agent_id": 1, "is_active": 1},
        ]
        res = client.post(
            "/api/partner/assignments/5/location",
            headers={"Authorization": f"Bearer {token}"},
            json={"latitude": 12.9718, "longitude": 77.6411},
        )
        assert res.status_code == 200
        mock_execute.assert_called_once()
        mock_emit.assert_called_once()
        assert mock_emit.call_args.kwargs.get("to") == "booking-5"
