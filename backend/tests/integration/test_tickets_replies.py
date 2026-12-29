"""US-011: Agent replies to a ticket.

AC-027: an agent posts a non-empty reply, appended to the ticket's thread with their
identity and a timestamp, visible to the end-user.
AC-028 / NFR-009: saving a reply triggers a SendGrid notification to the ticket's
end-user, and the reply stays saved and visible even when SendGrid fails.
"""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import AGENT_ROLE, USER_ROLE, ensure_user
from tests.helpers import strong_password


def _login(client: TestClient, db_session: Session, email: str, role: str) -> dict:
    """Make (or reuse) the account and sign `client` in as it. Returns the login body."""
    pw = strong_password()
    ensure_user(db_session, email=email, password=pw, role=role)
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    body = response.json()
    client.headers["Authorization"] = f"Bearer {body['token']}"
    return body


def _create_ticket(client: TestClient) -> str:
    created = client.post(
        "/tickets",
        json={
            "subject": "Printer not working",
            "description": "My office printer stopped printing after the last driver update",
        },
    )
    assert created.status_code == 201, created.text
    return created.json()["id"]


def test_tc009_end_user_denied_agent_only_reply_action(
    client: TestClient, db_session: Session
) -> None:
    _login(client, db_session, "alice.enduser@example.com", USER_ROLE)
    ticket_id = _create_ticket(client)

    response = client.post(
        f"/tickets/{ticket_id}/replies",
        json={"body": "Can you check this?"},
    )

    assert response.status_code == 403, response.text

    detail = client.get(f"/tickets/{ticket_id}")
    assert detail.status_code == 200, detail.text
    assert detail.json()["messages"] == []


def test_tc091_agent_posts_a_non_empty_reply_successfully(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    _login(client, db_session, "alice.enduser@example.com", USER_ROLE)
    ticket_id = _create_ticket(client)

    agent = _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)
    agent_id = agent["user"]["id"]

    fake_outside.reply(
        "sendgrid.send_reply_notification", {"accepted": True, "message_id": "msg-1"}
    )

    reply = client.post(
        f"/tickets/{ticket_id}/replies",
        json={"body": "Thanks for reaching out, we are looking into this."},
    )

    assert reply.status_code == 201, reply.text
    reply_body = reply.json()
    assert reply_body["id"]
    assert reply_body["body"] == "Thanks for reaching out, we are looking into this."
    assert reply_body["authorId"] == agent_id
    assert reply_body["createdAt"]

    detail = client.get(f"/tickets/{ticket_id}")
    assert detail.status_code == 200, detail.text
    messages = detail.json()["messages"]
    assert len(messages) == 1
    assert messages[0]["id"] == reply_body["id"]
    assert messages[0]["body"] == "Thanks for reaching out, we are looking into this."
    assert messages[0]["authorId"] == agent_id
    assert messages[0]["createdAt"]


def test_tc092_agent_cannot_post_an_empty_reply(client: TestClient, db_session: Session) -> None:
    _login(client, db_session, "alice.enduser@example.com", USER_ROLE)
    ticket_id = _create_ticket(client)

    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    response = client.post(f"/tickets/{ticket_id}/replies", json={"body": ""})

    assert response.status_code == 422, response.text

    detail = client.get(f"/tickets/{ticket_id}")
    assert detail.status_code == 200, detail.text
    assert detail.json()["messages"] == []


def test_tc093_end_user_cannot_post_a_reply(client: TestClient, db_session: Session) -> None:
    _login(client, db_session, "alice.enduser@example.com", USER_ROLE)
    ticket_id = _create_ticket(client)

    response = client.post(
        f"/tickets/{ticket_id}/replies",
        json={"body": "Can I get an update?"},
    )

    assert response.status_code == 403, response.text

    detail = client.get(f"/tickets/{ticket_id}")
    assert detail.status_code == 200, detail.text
    assert detail.json()["messages"] == []


def test_tc094_reply_on_a_ticket_that_does_not_exist(
    client: TestClient, db_session: Session
) -> None:
    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    response = client.post(
        "/tickets/ticket-nonexistent-404/replies",
        json={"body": "Hello"},
    )

    assert response.status_code == 404, response.text


def test_tc097_saved_reply_triggers_a_sendgrid_notification_to_the_end_user(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    end_user_email = "alice.enduser@example.com"
    _login(client, db_session, end_user_email, USER_ROLE)
    ticket_id = _create_ticket(client)

    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    fake_outside.reply(
        "sendgrid.send_reply_notification", {"accepted": True, "message_id": "msg-2"}
    )

    reply = client.post(
        f"/tickets/{ticket_id}/replies",
        json={"body": "Update: we found the issue."},
    )

    assert reply.status_code == 201, reply.text

    calls = fake_outside.calls("sendgrid.send_reply_notification")
    assert len(calls) == 1
    args, kwargs = calls[0]
    sent_args = list(args) + list(kwargs.values())
    assert end_user_email in sent_args


def test_tc098_reply_stays_saved_and_visible_when_sendgrid_fails(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    _login(client, db_session, "alice.enduser@example.com", USER_ROLE)
    ticket_id = _create_ticket(client)

    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    fake_outside.reply("sendgrid.send_reply_notification", RuntimeError("SendGrid is unavailable"))

    reply = client.post(
        f"/tickets/{ticket_id}/replies",
        json={"body": "Following up on your ticket."},
    )

    assert reply.status_code == 201, reply.text
    reply_body = reply.json()
    assert reply_body["body"] == "Following up on your ticket."

    detail = client.get(f"/tickets/{ticket_id}")
    assert detail.status_code == 200, detail.text
    messages = detail.json()["messages"]
    assert len(messages) == 1
    assert messages[0]["id"] == reply_body["id"]
    assert messages[0]["body"] == "Following up on your ticket."
