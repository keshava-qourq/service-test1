"""US-006: Raise a support ticket.

AC-015: a signed-in end-user submitting a ticket with a non-empty subject and
description gets it created as Open, linked to them, with a creation timestamp.
AC-016: a ticket submitted with an empty subject or empty description is rejected
with a validation message and nothing is created.
"""

from uuid import uuid4

from fastapi.testclient import TestClient

from tests.helpers import strong_password


def _signed_in_user(client: TestClient) -> dict:
    email = f"ticket-user-{uuid4().hex[:8]}@example.com"
    pw = strong_password()
    signup = client.post("/auth/signup", json={"email": email, "password": pw})
    assert signup.status_code == 200, signup.text
    tok = signup.json()["token"]
    client.headers["Authorization"] = f"Bearer {tok}"
    return signup.json()["user"]


def test_tc053_signed_in_user_creates_a_ticket_with_subject_and_description(
    client: TestClient,
) -> None:
    user = _signed_in_user(client)

    response = client.post(
        "/tickets",
        json={
            "subject": "Cannot access my account",
            "description": (
                "I have tried logging in multiple times since yesterday but keep getting an error."
            ),
        },
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["subject"] == "Cannot access my account"
    assert body["status"] == "Open"
    assert body["requesterId"] == user["id"]
    assert body["createdAt"]
    assert body["id"]


def test_tc056_ticket_creation_rejected_when_subject_is_empty(client: TestClient) -> None:
    _signed_in_user(client)

    response = client.post(
        "/tickets",
        json={"subject": "", "description": "The app crashes when I click save."},
    )

    assert response.status_code == 422


def test_tc057_ticket_creation_rejected_when_description_is_empty(client: TestClient) -> None:
    _signed_in_user(client)

    response = client.post(
        "/tickets",
        json={"subject": "App crash", "description": ""},
    )

    assert response.status_code == 422
