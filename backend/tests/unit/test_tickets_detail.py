"""Unit tests for ticket detail (app/routers/tickets.py::get_ticket).

AC-023: the end-user who raised a ticket, or an agent or admin, sees its subject,
description, status, attachments and ordered message thread.
AC-024: an end-user who did not raise a ticket is denied access.
"""

from collections.abc import Iterator
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, AGENT_ROLE, USER_ROLE, ensure_user, find_user
from app.database import Base
from app.models import Attachment, Ticket, TicketMessage
from app.routers.tickets import get_ticket
from tests.helpers import strong_password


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
        description="My office printer stopped printing after the last driver update",
        status="Open",
        requester_id=str(requester.id),
        created_at=datetime.now(UTC),
    )
    db_session.add(ticket)
    db_session.flush()
    db_session.commit()
    return ticket


def test_ac023_owner_sees_subject_description_status_attachments_and_messages(
    db_session: Session,
) -> None:
    requester = _make_user(db_session, "alice@example.com")
    ticket = _make_ticket(db_session, requester)
    db_session.add(
        Attachment(
            id=str(uuid4()),
            ticket_id=ticket.id,
            filename="printer-error.png",
            storage_key=f"tickets/{ticket.id}/printer-error.png",
            created_at=datetime.now(UTC),
        )
    )
    db_session.add(
        TicketMessage(
            id=str(uuid4()),
            ticket_id=ticket.id,
            author_id=str(requester.id),
            body="Any update?",
            created_at=datetime.now(UTC),
        )
    )
    db_session.commit()

    detail = get_ticket(ticket.id, requester, db_session)

    assert detail.subject == "Printer not working"
    assert detail.description == ("My office printer stopped printing after the last driver update")
    assert detail.status == "Open"
    assert [a.filename for a in detail.attachments] == ["printer-error.png"]
    assert len(detail.messages) == 1
    assert detail.messages[0].body == "Any update?"


def test_ac023_messages_are_returned_in_order(db_session: Session) -> None:
    requester = _make_user(db_session, "ordered@example.com")
    ticket = _make_ticket(db_session, requester)
    first = TicketMessage(
        id=str(uuid4()),
        ticket_id=ticket.id,
        author_id=str(requester.id),
        body="first",
        created_at=datetime(2026, 1, 1, tzinfo=UTC),
    )
    second = TicketMessage(
        id=str(uuid4()),
        ticket_id=ticket.id,
        author_id=str(requester.id),
        body="second",
        created_at=datetime(2026, 1, 2, tzinfo=UTC),
    )
    db_session.add_all([second, first])
    db_session.commit()

    detail = get_ticket(ticket.id, requester, db_session)

    assert [m.body for m in detail.messages] == ["first", "second"]


def test_ac023_agent_sees_detail_of_a_ticket_raised_by_another_user(
    db_session: Session,
) -> None:
    requester = _make_user(db_session, "dana@example.com")
    agent = _make_user(db_session, "sam.agent@example.com", role=AGENT_ROLE)
    ticket = _make_ticket(db_session, requester)

    detail = get_ticket(ticket.id, agent, db_session)

    assert detail.subject == "Printer not working"
    assert detail.requester_id == str(requester.id)


def test_ac023_admin_sees_detail_of_a_ticket_raised_by_an_end_user(
    db_session: Session,
) -> None:
    requester = _make_user(db_session, "bob@example.com")
    admin = _make_user(db_session, "admin@example.com", role=ADMIN_ROLE)
    ticket = _make_ticket(db_session, requester)

    detail = get_ticket(ticket.id, admin, db_session)

    assert detail.subject == "Printer not working"
    assert detail.requester_id == str(requester.id)


def test_ac024_end_user_denied_opening_a_ticket_they_did_not_raise(
    db_session: Session,
) -> None:
    owner = _make_user(db_session, "carol@example.com")
    other = _make_user(db_session, "dana2@example.com")
    ticket = _make_ticket(db_session, owner)

    with pytest.raises(HTTPException) as exc_info:
        get_ticket(ticket.id, other, db_session)

    assert exc_info.value.status_code == 403


def test_ac023_unknown_ticket_is_404(db_session: Session) -> None:
    user = _make_user(db_session, "eve@example.com")

    with pytest.raises(HTTPException) as exc_info:
        get_ticket(str(uuid4()), user, db_session)

    assert exc_info.value.status_code == 404
