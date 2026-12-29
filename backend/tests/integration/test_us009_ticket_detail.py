"""US-009: View ticket detail with status and threaded history.

AC-023: the end-user who raised a ticket, or an agent or admin, sees its subject,
description, current status, attachments and the ordered thread of messages.
AC-024: an end-user who did not raise a ticket is denied access to it.
"""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, AGENT_ROLE, USER_ROLE, ensure_user
from tests.helpers import strong_password


def _login(client: TestClient, db_session: Session, email: str, role: str) -> None:
    """Make (or reuse) the account and sign `client` in as it, as the case's own step."""
    pw = strong_password()
    ensure_user(db_session, email=email, password=pw, role=role)
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    client.headers["Authorization"] = f"Bearer {response.json()['token']}"


def test_tc084_end_user_views_full_detail_of_own_ticket(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    _login(client, db_session, "alice.enduser@example.com", USER_ROLE)

    fake_outside.reply(
        "amazon_s3.upload_document",
        {"key": "tickets/attachments/printer-error.png", "size": 2048},
    )
    created = client.post(
        "/tickets",
        data={
            "subject": "Printer not working",
            "description": "My office printer stopped printing after the last driver update",
        },
        files=[("files", ("printer-error.png", b"fake-png-bytes", "image/png"))],
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]
    assert created.json()["status"] == "Open"

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    body = detail.json()
    assert body["subject"] == "Printer not working"
    assert body["description"] == "My office printer stopped printing after the last driver update"
    assert body["status"] == "Open"
    assert [a["filename"] for a in body["attachments"]] == ["printer-error.png"]
    assert body["messages"] == []


def test_tc085_agent_views_full_detail_of_a_ticket_raised_by_another_user(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    _login(client, db_session, "dana@example.com", USER_ROLE)

    fake_outside.reply(
        "amazon_s3.upload_document",
        {"key": "tickets/attachments/invoice-screenshot.png", "size": 4096},
    )
    created = client.post(
        "/tickets",
        data={
            "subject": "Invoice discrepancy",
            "description": "My latest invoice shows an extra charge I do not recognize",
        },
        files=[("files", ("invoice-screenshot.png", b"fake-png-bytes", "image/png"))],
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]
    assert created.json()["status"] == "Open"

    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    body = detail.json()
    assert body["subject"] == "Invoice discrepancy"
    assert body["description"] == "My latest invoice shows an extra charge I do not recognize"
    assert body["status"] == "Open"
    assert [a["filename"] for a in body["attachments"]] == ["invoice-screenshot.png"]
    assert body["messages"] == []


def test_tc086_admin_views_full_detail_of_a_ticket_raised_by_an_end_user(
    client: TestClient, db_session: Session
) -> None:
    _login(client, db_session, "bob@example.com", USER_ROLE)

    created = client.post(
        "/tickets",
        json={
            "subject": "Cannot upload file",
            "description": "The upload button does nothing when I click it",
        },
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]
    assert created.json()["status"] == "Open"

    _login(client, db_session, "admin@example.com", ADMIN_ROLE)

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    body = detail.json()
    assert body["subject"] == "Cannot upload file"
    assert body["description"] == "The upload button does nothing when I click it"
    assert body["status"] == "Open"
    assert body["attachments"] == []
    assert body["messages"] == []


def test_tc089_end_user_denied_opening_a_ticket_they_did_not_raise(
    client: TestClient, db_session: Session
) -> None:
    _login(client, db_session, "carol@example.com", USER_ROLE)

    created = client.post(
        "/tickets",
        json={
            "subject": "Password reset not working",
            "description": "The reset link in the email leads to an error page",
        },
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]

    _login(client, db_session, "dana@example.com", USER_ROLE)

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 403, detail.text
    body = detail.json()
    assert isinstance(body.get("detail"), str) and body["detail"]
