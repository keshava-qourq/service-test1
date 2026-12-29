"""Unit tests for attachment storage and validation on ticket creation and replies.

AC-017: a file of an allowed type and within the allowed size is stored and appears as
a downloadable attachment on the ticket.
AC-018: a file of a disallowed type or over the size limit is rejected with a message
explaining the limit, and the ticket or reply is not blocked from being saved without
it.
"""

import io
from collections.abc import Iterator
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi import HTTPException, UploadFile
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.auth import AGENT_ROLE, USER_ROLE, ensure_user, find_user
from app.database import Base
from app.models import Attachment, Ticket
from app.routers.tickets import create_reply, create_ticket
from app.schemas import ReplyCreateRequest, TicketCreateRequest
from app.services import MAX_ATTACHMENT_SIZE_BYTES
from tests.helpers import strong_password
from tests.quorq_fakes import FakeOutside


@pytest.fixture
def db_session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    session = Session(bind=engine)
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


def _make_user(db_session: Session, email: str, role: str = USER_ROLE) -> object:
    pw = strong_password()
    ensure_user(db_session, email=email, password=pw, role=role)
    db_session.commit()
    user = find_user(db_session, email)
    assert user is not None
    return user


def _make_ticket(db_session: Session, requester) -> Ticket:
    ticket = Ticket(
        id=str(uuid4()),
        subject="Printer not working",
        description="It stopped printing after the last driver update",
        status="Open",
        requester_id=str(requester.id),
        created_at=datetime.now(UTC),
    )
    db_session.add(ticket)
    db_session.flush()
    db_session.commit()
    return ticket


def _upload(filename: str, content: bytes, content_type: str) -> UploadFile:
    return UploadFile(
        filename=filename, file=io.BytesIO(content), headers={"content-type": content_type}
    )


def test_ac017_ticket_with_an_allowed_file_stores_it_as_an_attachment(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    fake_outside.reply(
        "amazon_s3.upload_document",
        {"key": "tickets/attachment/screenshot.png", "size": 200},
    )
    user = _make_user(db_session, "alice@example.com")
    body = TicketCreateRequest(subject="Login button broken", description="Screenshot attached")
    upload = _upload("screenshot.png", b"x" * 200, "image/png")

    response = create_ticket(body, user, db_session, files=[upload])

    stored = db_session.scalars(select(Attachment).where(Attachment.ticket_id == response.id)).all()
    assert len(stored) == 1
    assert stored[0].filename == "screenshot.png"


def test_ac017_reply_with_an_allowed_file_stores_it_as_an_attachment(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    fake_outside.reply(
        "amazon_s3.upload_document",
        {"key": "tickets/attachment/fix-notes.pdf", "size": 1024},
    )
    fake_outside.reply("sendgrid.send_reply_notification", {"accepted": True, "message_id": "m"})
    requester = _make_user(db_session, "dana@example.com")
    agent = _make_user(db_session, "sam.agent@example.com", role=AGENT_ROLE)
    ticket = _make_ticket(db_session, requester)
    upload = _upload("fix-notes.pdf", b"y" * 1024, "application/pdf")

    create_reply(
        ticket.id, ReplyCreateRequest(body="Here is the fix"), agent, db_session, files=[upload]
    )

    stored = db_session.scalars(select(Attachment).where(Attachment.ticket_id == ticket.id)).all()
    assert len(stored) == 1
    assert stored[0].filename == "fix-notes.pdf"


def test_ac018_rejects_a_disallowed_file_type_without_blocking_the_ticket(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    user = _make_user(db_session, "bob@example.com")
    body = TicketCreateRequest(subject="Virus report", description="attaching exe")
    upload = _upload("virus.exe", b"z" * 1024, "application/octet-stream")

    with pytest.raises(HTTPException) as exc_info:
        create_ticket(body, user, db_session, files=[upload])
    assert exc_info.value.status_code == 422
    # A real request rolls the session back when it closes (app/database.py::get_db);
    # a unit test that keeps reusing the session does that itself.
    db_session.rollback()

    assert db_session.scalar(select(Ticket)) is None

    response = create_ticket(body, user, db_session)
    assert response.status == "Open"
    stored = db_session.scalars(select(Attachment).where(Attachment.ticket_id == response.id)).all()
    assert stored == []


def test_ac018_rejects_an_oversized_file_without_blocking_the_reply(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    fake_outside.reply("sendgrid.send_reply_notification", {"accepted": True, "message_id": "m"})
    requester = _make_user(db_session, "erin@example.com")
    agent = _make_user(db_session, "sam2.agent@example.com", role=AGENT_ROLE)
    ticket = _make_ticket(db_session, requester)
    oversized = _upload("diagnostic.zip", b"a" * (MAX_ATTACHMENT_SIZE_BYTES + 1), "application/zip")

    with pytest.raises(HTTPException) as exc_info:
        create_reply(
            ticket.id, ReplyCreateRequest(body="Large file"), agent, db_session, files=[oversized]
        )
    assert exc_info.value.status_code == 422
    db_session.rollback()

    assert db_session.scalar(select(Attachment).where(Attachment.ticket_id == ticket.id)) is None

    response = create_reply(ticket.id, ReplyCreateRequest(body="Large file"), agent, db_session)
    assert response.body == "Large file"
    assert db_session.scalar(select(Attachment).where(Attachment.ticket_id == ticket.id)) is None
