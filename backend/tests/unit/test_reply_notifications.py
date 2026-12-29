"""Unit tests for the reply's SendGrid notification (US-011.2): app/services.py.

AC-028: saving an agent's reply triggers a SendGrid notification to the ticket's
end-user.
NFR-009: a SendGrid outage or error does not lose or hide the reply; the reply stays
saved and visible, and the failure is recorded for follow-up.
"""

from collections.abc import Iterator
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.auth import AGENT_ROLE, USER_ROLE, ensure_user, find_user
from app.database import Base
from app.models import NotificationFailure, Ticket, TicketMessage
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


def test_ac028_saved_reply_triggers_a_sendgrid_notification(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    fake_outside.reply(
        "sendgrid.send_reply_notification", {"accepted": True, "message_id": "msg-1"}
    )
    requester = _make_user(db_session, "alice@example.com")
    agent = _make_user(db_session, "sam.agent@example.com", role=AGENT_ROLE)
    ticket = _make_ticket(db_session, requester)

    create_reply(ticket.id, ReplyCreateRequest(body="We found the issue."), agent, db_session)

    calls = fake_outside.calls("sendgrid.send_reply_notification")
    assert len(calls) == 1
    _, kwargs = calls[0]
    assert kwargs["to_email"] == "alice@example.com"
    assert kwargs["ticket_id"] == ticket.id
    assert kwargs["ticket_subject"] == ticket.subject


def test_nfr009_reply_stays_saved_and_failure_recorded_when_sendgrid_errors(
    db_session: Session, fake_outside: FakeOutside
) -> None:
    fake_outside.reply("sendgrid.send_reply_notification", RuntimeError("SendGrid is down"))
    requester = _make_user(db_session, "bob@example.com")
    agent = _make_user(db_session, "sam2.agent@example.com", role=AGENT_ROLE)
    ticket = _make_ticket(db_session, requester)

    response = create_reply(
        ticket.id, ReplyCreateRequest(body="Following up on your ticket."), agent, db_session
    )

    assert response.body == "Following up on your ticket."
    stored = db_session.scalars(
        select(TicketMessage).where(TicketMessage.ticket_id == ticket.id)
    ).all()
    assert len(stored) == 1

    failures = db_session.scalars(
        select(NotificationFailure).where(NotificationFailure.ticket_id == ticket.id)
    ).all()
    assert len(failures) == 1
    assert failures[0].recipient_email == "bob@example.com"
    assert failures[0].ticket_message_id == stored[0].id
