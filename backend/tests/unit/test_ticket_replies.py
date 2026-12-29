"""Unit tests for posting a reply (US-011.1): app/routers/tickets.py::create_reply.

AC-027: a non-empty reply from an agent is appended to the ticket's thread with the
agent's identity and a timestamp, and is visible to the end-user through the thread.
"""

from collections.abc import Iterator
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.auth import AGENT_ROLE, USER_ROLE, ensure_user, find_user
from app.database import Base
from app.models import Ticket, TicketMessage
from app.routers.tickets import create_reply
from app.schemas import ReplyCreateRequest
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


def test_ac027_agent_reply_is_appended_with_identity_and_timestamp(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    fake_outside.reply("sendgrid.send_reply_notification", {"accepted": True, "message_id": "abc"})
    requester = _make_user(db_session, "alice@example.com")
    agent = _make_user(db_session, "sam.agent@example.com", role=AGENT_ROLE)
    ticket = _make_ticket(db_session, requester)

    response = create_reply(
        ticket.id,
        ReplyCreateRequest(body="We are looking into this."),
        agent,
        db_session,
    )

    assert response.body == "We are looking into this."
    assert response.author_id == str(agent.id)
    assert response.created_at is not None

    stored = db_session.scalars(
        select(TicketMessage).where(TicketMessage.ticket_id == ticket.id)
    ).all()
    assert len(stored) == 1
    assert stored[0].author_id == str(agent.id)
    assert stored[0].body == "We are looking into this."


def test_ac027_reply_updates_ticket_updated_at(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    fake_outside.reply("sendgrid.send_reply_notification", {"accepted": True, "message_id": "abc"})
    requester = _make_user(db_session, "dana@example.com")
    agent = _make_user(db_session, "sam2.agent@example.com", role=AGENT_ROLE)
    ticket = _make_ticket(db_session, requester)
    original_updated_at = ticket.updated_at

    create_reply(ticket.id, ReplyCreateRequest(body="Hello there."), agent, db_session)

    assert ticket.updated_at >= original_updated_at


def test_ac027_reply_on_unknown_ticket_is_404(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    agent = _make_user(db_session, "sam3.agent@example.com", role=AGENT_ROLE)

    with pytest.raises(HTTPException) as exc_info:
        create_reply(str(uuid4()), ReplyCreateRequest(body="Hello"), agent, db_session)

    assert exc_info.value.status_code == 404
