"""US-007: Attach files to a ticket or reply.

AC-017: an allowed, within-limit file attached to a ticket or reply is stored and
appears as a downloadable attachment on the ticket.
AC-018: a disallowed file type or an oversized file is rejected with an explanatory
error, without blocking the ticket or reply from being saved without it.
AC-019: an authorized user (the ticket's owner, or an agent/admin) can download a
ticket's attachment; an unauthorized user is denied.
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


def test_tc101_create_ticket_with_allowed_attachment_stored_and_downloadable(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    _login(client, db_session, "alice@example.com", USER_ROLE)

    fake_outside.reply(
        "amazon_s3.upload_document",
        {"key": "tickets/attachments/screenshot-C1.png", "size": 204800},
    )

    created = client.post(
        "/tickets",
        data={"subject": "Login button broken", "description": "Screenshot attached"},
        files=[("files", ("screenshot-C1.png", b"\x89PNG" + b"0" * 204796, "image/png"))],
    )

    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]
    assert created.json()["status"] == "Open"

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    attachments = detail.json()["attachments"]
    assert [a["filename"] for a in attachments] == ["screenshot-C1.png"]
    attachment_id = attachments[0]["id"]

    fake_outside.reply(
        "amazon_s3.generate_download_url",
        "https://bucket.s3.amazonaws.com/tickets/attachments/screenshot-C1.png?X-Amz-Signature=sig",
    )

    download = client.get(f"/attachments/{attachment_id}/download")

    assert download.status_code == 200, download.text
    body = download.json()
    assert body["downloadUrl"]
    assert body["expiresAt"]


def test_tc102_agent_reply_with_allowed_attachment_stored_and_downloadable(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    _login(client, db_session, "alice.enduser@example.com", USER_ROLE)
    created = client.post(
        "/tickets",
        json={"subject": "Login issue", "description": "Cannot sign in to my account"},
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]

    agent = _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)
    agent_id = agent["user"]["id"]

    fake_outside.reply(
        "amazon_s3.upload_document",
        {"key": "tickets/attachments/fix-notes-C2.pdf", "size": 1048576},
    )
    fake_outside.reply(
        "sendgrid.send_reply_notification", {"accepted": True, "message_id": "msg-c2"}
    )

    reply = client.post(
        f"/tickets/{ticket_id}/replies",
        data={"body": "Here is the fix document"},
        files=[("files", ("fix-notes-C2.pdf", b"%PDF-1.4" + b"0" * 1048568, "application/pdf"))],
    )

    assert reply.status_code == 201, reply.text
    assert reply.json()["authorId"] == agent_id

    detail = client.get(f"/tickets/{ticket_id}")

    assert detail.status_code == 200, detail.text
    body = detail.json()
    assert len(body["messages"]) == 1
    assert body["messages"][0]["body"] == "Here is the fix document"
    assert [a["filename"] for a in body["attachments"]] == ["fix-notes-C2.pdf"]


def test_tc105_create_ticket_with_disallowed_file_type_rejected_but_still_saveable(
    client: TestClient, db_session: Session
) -> None:
    _login(client, db_session, "alice@example.com", USER_ROLE)

    rejected = client.post(
        "/tickets",
        data={"subject": "Virus report", "description": "attaching exe"},
        files=[
            (
                "files",
                ("virus-C5.exe", b"MZ" + b"0" * 1048574, "application/x-msdownload"),
            )
        ],
    )

    assert rejected.status_code == 422, rejected.text

    created = client.post(
        "/tickets",
        data={"subject": "Virus report", "description": "attaching exe"},
    )

    assert created.status_code == 201, created.text
    body = created.json()
    assert body["status"] == "Open"

    detail = client.get(f"/tickets/{body['id']}")
    assert detail.status_code == 200, detail.text
    assert detail.json()["attachments"] == []


def test_tc106_reply_with_oversized_file_rejected_but_still_saveable(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    _login(client, db_session, "alice.enduser@example.com", USER_ROLE)
    created = client.post(
        "/tickets",
        json={"subject": "Login issue", "description": "Cannot sign in to my account"},
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]

    _login(client, db_session, "sam.agent@example.com", AGENT_ROLE)

    oversized = client.post(
        f"/tickets/{ticket_id}/replies",
        data={"body": "Attaching large diagnostic file"},
        files=[
            (
                "files",
                ("diagnostic-C6.zip", b"0" * (100 * 1024 * 1024), "application/zip"),
            )
        ],
    )

    assert oversized.status_code == 422, oversized.text

    fake_outside.reply(
        "sendgrid.send_reply_notification", {"accepted": True, "message_id": "msg-c6"}
    )

    reply = client.post(
        f"/tickets/{ticket_id}/replies",
        data={"body": "Attaching large diagnostic file"},
    )

    assert reply.status_code == 201, reply.text
    assert reply.json()["body"] == "Attaching large diagnostic file"

    detail = client.get(f"/tickets/{ticket_id}")
    assert detail.status_code == 200, detail.text
    body = detail.json()
    assert len(body["messages"]) == 1
    assert body["attachments"] == []


def test_tc109_ticket_owner_downloads_their_own_attachment(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    _login(client, db_session, "alice@example.com", USER_ROLE)

    fake_outside.reply(
        "amazon_s3.upload_document",
        {"key": "tickets/attachments/screenshot-C1.png", "size": 204800},
    )

    created = client.post(
        "/tickets",
        data={"subject": "Login button broken", "description": "Screenshot attached"},
        files=[("files", ("screenshot-C1.png", b"\x89PNG" + b"0" * 204796, "image/png"))],
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]

    detail = client.get(f"/tickets/{ticket_id}")
    assert detail.status_code == 200, detail.text
    attachments = detail.json()["attachments"]
    assert [a["filename"] for a in attachments] == ["screenshot-C1.png"]
    attachment_id = attachments[0]["id"]

    fake_outside.reply(
        "amazon_s3.generate_download_url",
        "https://bucket.s3.amazonaws.com/tickets/attachments/screenshot-C1.png?X-Amz-Signature=sig",
    )

    download = client.get(f"/attachments/{attachment_id}/download")

    assert download.status_code == 200, download.text
    assert download.json()["downloadUrl"]


def test_tc110_unauthorized_user_cannot_download_another_users_attachment(
    client: TestClient, db_session: Session, fake_outside
) -> None:
    _login(client, db_session, "alice@example.com", USER_ROLE)

    fake_outside.reply(
        "amazon_s3.upload_document",
        {"key": "tickets/attachments/screenshot-C1.png", "size": 204800},
    )

    created = client.post(
        "/tickets",
        data={"subject": "Login button broken", "description": "Screenshot attached"},
        files=[("files", ("screenshot-C1.png", b"\x89PNG" + b"0" * 204796, "image/png"))],
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]

    detail = client.get(f"/tickets/{ticket_id}")
    assert detail.status_code == 200, detail.text
    attachments = detail.json()["attachments"]
    attachment_id = attachments[0]["id"]

    _login(client, db_session, "bob@example.com", USER_ROLE)

    download = client.get(f"/attachments/{attachment_id}/download")

    assert download.status_code == 403, download.text
