"""US-012: Agent changes ticket status.

AC-029: an agent viewing a ticket changes its status to Open, In Progress, Resolved or
Closed and saves; the ticket shows the new status and its last-updated time changes.
AC-030: once the status has changed, the end-user who raised the ticket sees the
current status.
"""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import AGENT_ROLE, USER_ROLE, ensure_user
from tests.helpers import strong_password


def _login(client: TestClient, db_session: Session, email: str, role: str) -> None:
    """Make (or reuse) the account and sign `client` in as it, as the case's own step."""
    pw = strong_password()
    ensure_user(db_session, email=email, password=pw, role=role)
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    client.headers["Authorization"] = f"Bearer {response.json()['token']}"


def _create_ticket_700(client: TestClient, db_session: Session) -> tuple[str, str]:
    """ticket-700, raised by alice.enduser@example.com, with status Open.

    Returns the ticket id and the bearer token alice signed in with, so a test can
    switch back to her later without registering her account a second time with a
    fresh (and so non-matching) password.
    """
    _login(client, db_session, "alice.enduser@example.com", USER_ROLE)
    alice_token = client.headers["Authorization"]
    created = client.post(
        "/tickets",
        json={
            "subject": "Login issue",
            "description": "Cannot sign in to my account",
        },
    )
    assert created.status_code == 201, created.text
    assert created.json()["status"] == "Open"
    return created.json()["id"], alice_token


def test_tc075_agent_changes_ticket_status_and_last_updated_time_advances(
    client: TestClient, db_session: Session
) -> None:
    ticket_id, _alice_token = _create_ticket_700(client, db_session)
    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    first = client.patch(f"/tickets/{ticket_id}/status", json={"status": "In Progress"})

    assert first.status_code == 200, first.text
    first_body = first.json()
    assert first_body["status"] == "In Progress"
    assert first_body["updatedAt"]

    second = client.patch(f"/tickets/{ticket_id}/status", json={"status": "Resolved"})

    assert second.status_code == 200, second.text
    second_body = second.json()
    assert second_body["status"] == "Resolved"
    assert second_body["updatedAt"]
    assert second_body["updatedAt"] > first_body["updatedAt"]

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    assert detail.json()["status"] == "Resolved"


def test_tc076_status_change_rejected_for_an_invalid_status_value(
    client: TestClient, db_session: Session
) -> None:
    ticket_id, _alice_token = _create_ticket_700(client, db_session)
    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    response = client.patch(f"/tickets/{ticket_id}/status", json={"status": "Pending"})

    assert response.status_code == 422, response.text

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    assert detail.json()["status"] == "Open"


def test_tc077_status_change_rejected_for_a_ticket_that_does_not_exist(
    client: TestClient, db_session: Session
) -> None:
    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    response = client.patch("/tickets/ticket-nonexistent-888/status", json={"status": "Closed"})

    assert response.status_code == 404, response.text


def test_tc078_end_user_cannot_change_a_tickets_status(
    client: TestClient, db_session: Session
) -> None:
    ticket_id, _alice_token = _create_ticket_700(client, db_session)
    # alice.enduser@example.com is already signed in from ticket creation.

    response = client.patch(f"/tickets/{ticket_id}/status", json={"status": "Closed"})

    assert response.status_code == 403, response.text

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    assert detail.json()["status"] == "Open"


def test_tc080_status_change_rejected_when_the_status_field_is_missing(
    client: TestClient, db_session: Session
) -> None:
    ticket_id, _alice_token = _create_ticket_700(client, db_session)
    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    response = client.patch(f"/tickets/{ticket_id}/status", json={})

    assert response.status_code == 422, response.text

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    assert detail.json()["status"] == "Open"


def test_tc081_unauthenticated_caller_cannot_change_ticket_status(
    client: TestClient, db_session: Session
) -> None:
    ticket_id, alice_token = _create_ticket_700(client, db_session)
    del client.headers["Authorization"]

    response = client.patch(f"/tickets/{ticket_id}/status", json={"status": "Closed"})

    assert response.status_code == 401, response.text

    client.headers["Authorization"] = alice_token
    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    assert detail.json()["status"] == "Open"


def test_tc082_end_user_sees_the_current_status_after_an_agent_changes_it(
    client: TestClient, db_session: Session
) -> None:
    ticket_id, alice_token = _create_ticket_700(client, db_session)
    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)
    changed = client.patch(f"/tickets/{ticket_id}/status", json={"status": "Resolved"})
    assert changed.status_code == 200, changed.text

    client.headers["Authorization"] = alice_token

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    assert detail.json()["status"] == "Resolved"
