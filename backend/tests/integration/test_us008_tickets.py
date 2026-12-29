"""US-008: View and list my own tickets.

AC-020: a signed-in end-user's ticket list shows only their own tickets, with
subject, status and last-updated time, most recently updated first.
AC-021: an end-user with no tickets sees an empty list.
AC-022: a list with more items than fit on one page is paginated at a fixed size.

Also covers the related ticket-queue cases (AC-015, AC-025, AC-026) that exercise
the same GET /tickets endpoint for agents and for access control.
"""

from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import AGENT_ROLE, USER_ROLE, ensure_user
from app.main import app
from app.models import Ticket
from tests.helpers import strong_password


def _email(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:8]}@example.com"


def _set_status(db_session: Session, ticket_id: str, status: str) -> None:
    """Move a ticket to a status no endpoint of this story can set, for a filter test."""
    ticket = db_session.scalar(select(Ticket).where(Ticket.id == ticket_id))
    assert ticket is not None
    ticket.status = status
    db_session.commit()


def _login_as(
    client: TestClient, db_session: Session, role: str, email: str | None = None
) -> tuple[TestClient, dict]:
    """A fresh signed-in client for a user of the given role, made for this test only.

    Takes `client` only to make sure its fixture has pointed the app's `get_db` at
    `db_session`: every `TestClient(app)` then shares that same database connection.
    """
    email = email or _email(role)
    pw = strong_password()
    ensure_user(db_session, email=email, password=pw, role=role)
    tc = TestClient(app)
    response = tc.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    body = response.json()
    tc.headers["Authorization"] = f"Bearer {body['token']}"
    return tc, body["user"]


def _create_ticket(tc: TestClient, subject: str, description: str) -> dict:
    response = tc.post("/tickets", json={"subject": subject, "description": description})
    assert response.status_code == 201, response.text
    return response.json()


def test_tc015_unauthenticated_request_for_tickets_is_denied(client: TestClient) -> None:
    response = client.get("/tickets", params={"page": 1, "page_size": 10})

    assert response.status_code == 401
    assert "items" not in response.text


def test_tc054_created_ticket_is_linked_to_the_signed_in_user(
    client: TestClient, db_session: Session
) -> None:
    bob_client, bob = _login_as(client, db_session, USER_ROLE)

    created = _create_ticket(
        bob_client,
        "Invoice question",
        "My last invoice shows a charge I do not recognize.",
    )
    assert created["status"] == "Open"
    assert created["id"]
    assert created["createdAt"]

    listing = bob_client.get("/tickets", params={"page": 1, "page_size": 10})

    assert listing.status_code == 200
    body = listing.json()
    match = next((item for item in body["items"] if item["id"] == created["id"]), None)
    assert match is not None
    assert match["requesterEmail"] == bob["email"]


def test_tc068_own_tickets_list_newest_first_excludes_others(
    client: TestClient, db_session: Session
) -> None:
    alice_client, _alice = _login_as(client, db_session, USER_ROLE, email=_email("alice-tickets"))
    bob_client, _bob = _login_as(client, db_session, USER_ROLE, email=_email("bob-tickets"))

    ticket_a1 = _create_ticket(
        alice_client,
        "Cannot reset password",
        "I forgot my password and the reset link did not arrive",
    )
    ticket_a2 = _create_ticket(
        alice_client,
        "Invoice question",
        "Why was I charged twice this month",
    )
    _create_ticket(
        bob_client,
        "Printer not working",
        "My printer will not turn on",
    )

    response = alice_client.get("/tickets", params={"page": 1, "page_size": 10})

    assert response.status_code == 200
    body = response.json()
    assert [item["id"] for item in body["items"]] == [ticket_a2["id"], ticket_a1["id"]]
    for item in body["items"]:
        assert item["subject"]
        assert item["status"]
        assert item["updatedAt"]


def test_tc071_tickets_list_returns_empty_result_for_a_user_with_no_tickets(
    client: TestClient, db_session: Session
) -> None:
    diego_client, _diego = _login_as(client, db_session, USER_ROLE, email=_email("diego-notickets"))

    response = diego_client.get("/tickets", params={"page": 1, "page_size": 10})

    assert response.status_code == 200
    body = response.json()
    assert body["items"] == []
    assert body["total"] == 0


def test_tc073_tickets_list_is_split_into_fixed_size_pages(
    client: TestClient, db_session: Session
) -> None:
    helena_client, _helena = _login_as(client, db_session, USER_ROLE, email=_email("helena-paging"))
    for n in range(1, 16):
        _create_ticket(helena_client, f"Ticket H{n:02d}", f"Issue number {n}")

    page1 = helena_client.get("/tickets", params={"page": 1, "page_size": 10})
    page2 = helena_client.get("/tickets", params={"page": 2, "page_size": 10})

    assert page1.status_code == 200
    body1 = page1.json()
    assert len(body1["items"]) == 10
    assert body1["total"] == 15

    assert page2.status_code == 200
    body2 = page2.json()
    assert len(body2["items"]) == 5
    assert body2["total"] == 15


def test_tc060_agent_lists_all_tickets_with_required_fields(
    client: TestClient, db_session: Session
) -> None:
    agent_client, _agent = _login_as(client, db_session, AGENT_ROLE, email=_email("sam-agent"))
    end_user_client, end_user = _login_as(
        client, db_session, USER_ROLE, email=_email("alice-enduser")
    )
    other_client, other_user = _login_as(client, db_session, USER_ROLE, email=_email("tom-baker"))

    ticket_700 = _create_ticket(end_user_client, "Login issue", "Cannot sign in to my account")
    ticket_801 = _create_ticket(other_client, "Billing question", "Why is my bill higher")
    ticket_802 = _create_ticket(other_client, "Feature request", "Please add dark mode")
    ticket_803 = _create_ticket(other_client, "Account deletion", "Please delete my account")
    _set_status(db_session, ticket_801["id"], "In Progress")
    _set_status(db_session, ticket_802["id"], "Resolved")
    _set_status(db_session, ticket_803["id"], "Closed")

    response = agent_client.get("/tickets", params={"page": 1, "page_size": 10})

    assert response.status_code == 200
    body = response.json()
    ids = {item["id"] for item in body["items"]}
    assert {ticket_700["id"], ticket_801["id"], ticket_802["id"], ticket_803["id"]}.issubset(ids)
    for item in body["items"]:
        assert item["subject"]
        assert item["requesterEmail"]
        assert item["status"]
        assert item["updatedAt"]


def test_tc061_unauthenticated_call_to_ticket_list_is_denied(client: TestClient) -> None:
    response = client.get("/tickets", params={"page": 1, "page_size": 10})

    assert response.status_code == 401
    assert "items" not in response.text


def test_tc063_signed_in_end_user_is_denied_access_to_the_ticket_queue(
    auth_client: TestClient,
) -> None:
    response = auth_client.get("/tickets", params={"page": 1, "page_size": 10})

    # An end-user's own-tickets view returns 200 with only their tickets (AC-020);
    # the agent/admin queue access-control case (AC-025) expects 403 for this role.
    # Written as the case states; see risk.
    assert response.status_code == 403


def test_tc064_agent_filters_tickets_by_open_status(
    client: TestClient, db_session: Session
) -> None:
    agent_client, _agent = _login_as(client, db_session, AGENT_ROLE, email=_email("sam-agent"))
    end_user_client, _end_user = _login_as(
        client, db_session, USER_ROLE, email=_email("alice-enduser")
    )
    other_client, _other_user = _login_as(client, db_session, USER_ROLE, email=_email("tom-baker"))

    ticket_open = _create_ticket(end_user_client, "Login issue", "Cannot sign in to my account")
    ticket_in_progress = _create_ticket(other_client, "Billing question", "Why is my bill higher")
    _set_status(db_session, ticket_in_progress["id"], "In Progress")

    response = agent_client.get("/tickets", params={"status": "Open", "page": 1, "page_size": 10})

    assert response.status_code == 200
    body = response.json()
    assert all(item["status"] == "Open" for item in body["items"])
    ids = {item["id"] for item in body["items"]}
    assert ticket_open["id"] in ids
    assert ticket_in_progress["id"] not in ids


def test_tc065_agent_filters_tickets_by_in_progress_status(
    client: TestClient, db_session: Session
) -> None:
    agent_client, _agent = _login_as(client, db_session, AGENT_ROLE, email=_email("sam-agent"))
    end_user_client, _end_user = _login_as(
        client, db_session, USER_ROLE, email=_email("alice-enduser")
    )
    other_client, _other_user = _login_as(client, db_session, USER_ROLE, email=_email("tom-baker"))

    ticket_open = _create_ticket(end_user_client, "Login issue", "Cannot sign in to my account")
    ticket_in_progress = _create_ticket(other_client, "Billing question", "Why is my bill higher")
    _set_status(db_session, ticket_in_progress["id"], "In Progress")

    response = agent_client.get(
        "/tickets", params={"status": "In Progress", "page": 1, "page_size": 10}
    )

    assert response.status_code == 200
    body = response.json()
    assert all(item["status"] == "In Progress" for item in body["items"])
    ids = {item["id"] for item in body["items"]}
    assert ticket_in_progress["id"] in ids
    assert ticket_open["id"] not in ids


def test_tc066_filtering_by_an_invalid_status_value_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    agent_client, _agent = _login_as(client, db_session, AGENT_ROLE, email=_email("sam-agent"))

    response = agent_client.get(
        "/tickets", params={"status": "Pending", "page": 1, "page_size": 10}
    )

    assert response.status_code == 422
