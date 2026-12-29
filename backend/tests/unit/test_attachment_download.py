"""Unit tests for GET /attachments/{id}/download (app/routers/attachments.py).

AC-019: a caller who may access the attachment's ticket (its requester, or an agent or
admin) can download it; anyone else is refused with 403.
"""

from collections.abc import Iterator
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import AGENT_ROLE, USER_ROLE, ensure_user, find_user
from app.database import Base
from app.models import Attachment, Ticket
from app.routers.attachments import download_attachment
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


def _make_ticket_with_attachment(db_session: Session, requester) -> Attachment:
    ticket = Ticket(
        id=str(uuid4()),
        subject="Login button broken",
        description="Screenshot attached",
        status="Open",
        requester_id=str(requester.id),
        created_at=datetime.now(UTC),
    )
    db_session.add(ticket)
    db_session.flush()
    attachment = Attachment(
        id=str(uuid4()),
        ticket_id=ticket.id,
        filename="screenshot.png",
        storage_key=f"tickets/{ticket.id}/screenshot.png",
        created_at=datetime.now(UTC),
    )
    db_session.add(attachment)
    db_session.commit()
    return attachment


def test_ac019_ticket_owner_gets_a_download_url(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    fake_outside.reply(
        "amazon_s3.generate_download_url",
        "https://bucket.s3.amazonaws.com/screenshot.png?X-Amz-Signature=abc",
    )
    owner = _make_user(db_session, "alice@example.com")
    attachment = _make_ticket_with_attachment(db_session, owner)

    response = download_attachment(attachment.id, owner, db_session)

    assert response.download_url == (
        "https://bucket.s3.amazonaws.com/screenshot.png?X-Amz-Signature=abc"
    )
    assert response.expires_at is not None


def test_ac019_agent_may_download_an_attachment_on_another_users_ticket(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    fake_outside.reply(
        "amazon_s3.generate_download_url",
        "https://bucket.s3.amazonaws.com/screenshot.png?X-Amz-Signature=abc",
    )
    owner = _make_user(db_session, "dana@example.com")
    agent = _make_user(db_session, "sam.agent@example.com", role=AGENT_ROLE)
    attachment = _make_ticket_with_attachment(db_session, owner)

    response = download_attachment(attachment.id, agent, db_session)

    assert response.download_url.startswith("https://")


def test_ac019_another_user_is_denied_with_403(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    owner = _make_user(db_session, "carol@example.com")
    other = _make_user(db_session, "bob@example.com")
    attachment = _make_ticket_with_attachment(db_session, owner)

    with pytest.raises(HTTPException) as exc_info:
        download_attachment(attachment.id, other, db_session)

    assert exc_info.value.status_code == 403


def test_ac019_unknown_attachment_is_404(db_session: Session, fake_outside: FakeOutside) -> None:
    user = _make_user(db_session, "eve@example.com")

    with pytest.raises(HTTPException) as exc_info:
        download_attachment(str(uuid4()), user, db_session)

    assert exc_info.value.status_code == 404
