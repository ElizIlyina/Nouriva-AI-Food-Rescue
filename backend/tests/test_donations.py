
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def donation_payload():
    return {
        "product_name": "Fresh vegetables",
        "category": "Vegetables",
        "quantity_kg": "25.50",
        "expiry_date": (
            datetime.now(timezone.utc) + timedelta(days=3)
        ).isoformat(),
        "donor_name": "Green Market",
        "pickup_address": "Dubai, Business Bay",
        "description": "Fresh surplus vegetables",
    }


def create_test_donation(client: TestClient) -> dict:
    response = client.post(
        "/api/v1/donations",
        json=donation_payload(),
    )

    assert response.status_code == 201
    return response.json()


def test_create_donation(client):
    response = client.post(
        "/api/v1/donations",
        json=donation_payload(),
    )

    assert response.status_code == 201

    data = response.json()

    assert data["product_name"] == "Fresh vegetables"
    assert data["category"] == "Vegetables"
    assert data["quantity_kg"] == "25.50"
    assert data["donor_name"] == "Green Market"
    assert data["status"] == "available"
    assert data["id"] is not None


def test_list_donations(client):
    create_test_donation(client)

    response = client.get("/api/v1/donations")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["product_name"] == "Fresh vegetables"


def test_list_donations_pagination(client):
    create_test_donation(client)
    create_test_donation(client)

    response = client.get("/api/v1/donations?skip=0&limit=1")

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_get_donation(client):
    created = create_test_donation(client)

    response = client.get(
        f"/api/v1/donations/{created['id']}"
    )

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]


def test_get_missing_donation(client):
    response = client.get("/api/v1/donations/999999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Food donation not found"


def test_update_donation_status(client):
    created = create_test_donation(client)

    response = client.patch(
        f"/api/v1/donations/{created['id']}",
        json={"status": "reserved"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "reserved"


def test_update_donation_fields(client):
    created = create_test_donation(client)

    response = client.patch(
        f"/api/v1/donations/{created['id']}",
        json={
            "quantity_kg": "40.00",
            "description": "Updated quantity",
        },
    )

    assert response.status_code == 200
    assert response.json()["quantity_kg"] == "40.00"
    assert response.json()["description"] == "Updated quantity"


def test_update_missing_donation(client):
    response = client.patch(
        "/api/v1/donations/999999",
        json={"status": "reserved"},
    )

    assert response.status_code == 404


def test_update_invalid_status(client):
    created = create_test_donation(client)

    response = client.patch(
        f"/api/v1/donations/{created['id']}",
        json={"status": "unknown"},
    )

    assert response.status_code == 422


def test_reject_invalid_quantity(client):
    payload = donation_payload()
    payload["quantity_kg"] = "-5"

    response = client.post(
        "/api/v1/donations",
        json=payload,
    )

    assert response.status_code == 422


def test_reject_expiry_date_without_timezone(client):
    payload = donation_payload()
    payload["expiry_date"] = "2027-01-01T12:00:00"

    response = client.post(
        "/api/v1/donations",
        json=payload,
    )

    assert response.status_code == 422


def test_delete_donation(client):
    created = create_test_donation(client)

    response = client.delete(
        f"/api/v1/donations/{created['id']}"
    )

    assert response.status_code == 204

    get_response = client.get(
        f"/api/v1/donations/{created['id']}"
    )

    assert get_response.status_code == 404


def test_delete_missing_donation(client):
    response = client.delete("/api/v1/donations/999999")

    assert response.status_code == 404
