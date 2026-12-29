"""Unit tests for changing a ticket's status (app/routers/tickets.py).

AC-029: an agent changes a ticket's status to Open, In Progress, Resolved or Closed
and the ticket shows the new status with an advanced last-updated time.
AC-030: once the status has changed, a later read (by anyone allowed to view the
ticket) shows the current status.
"""

from collections.abc import Iterator
from datetime import timedelta

import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.database import Base
from app.models import Ticket
from app.routers.tickets import create_ticket, get_ticket, set_ticket_status
from app.schemas import TicketCreateRequest, TicketStatusUpdateRequest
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


def _make_ticket(db_session: Session, requester: object) -> str:
    created = create_ticket(
        TicketCreateRequest(subject="Cannot log in", description="It just spins forever."),
        requester,
        db_session,
    )
    return created.id


def test_ac029_changes_status_and_advances_updated_at(db_session: Session) -> None:
    alice = _make_user(db_session, "alice_status@example.com")
    ticket_id = _make_ticket(db_session, alice)
    ticket = db_session.get(Ticket, ticket_id)
    assert ticket is not None
    original_updated_at = ticket.updated_at
    ticket.updated_at = original_updated_at - timedelta(seconds=5)
    db_session.commit()

    response = set_ticket_status(
        ticket_id, TicketStatusUpdateRequest(status="In Progress"), db_session
    )

    assert response.status == "In Progress"
    assert response.updated_at > original_updated_at - timedelta(seconds=5)
    stored = db_session.get(Ticket, ticket_id)
    assert stored is not None
    assert stored.status == "In Progress"


def test_ac029_each_change_advances_updated_at_further(db_session: Session) -> None:
    alice = _make_user(db_session, "alice_status2@example.com")
    ticket_id = _make_ticket(db_session, alice)

    first = set_ticket_status(
        ticket_id, TicketStatusUpdateRequest(status="In Progress"), db_session
    )
    ticket = db_session.get(Ticket, ticket_id)
    assert ticket is not None
    ticket.updated_at = ticket.updated_at - timedelta(seconds=5)
    db_session.commit()

    second = set_ticket_status(ticket_id, TicketStatusUpdateRequest(status="Resolved"), db_session)

    assert second.status == "Resolved"
    assert second.updated_at > first.updated_at - timedelta(seconds=5)


def test_ac029_rejects_an_invalid_status_value() -> None:
    with pytest.raises(ValidationError):
        TicketStatusUpdateRequest(status="Pending")


def test_ac029_rejects_change_on_a_nonexistent_ticket(db_session: Session) -> None:
    with pytest.raises(HTTPException) as exc_info:
        set_ticket_status(
            "ticket-nonexistent-888", TicketStatusUpdateRequest(status="Closed"), db_session
        )

    assert exc_info.value.status_code == 404


def test_ac030_end_user_sees_the_current_status_after_an_agent_changes_it(
    db_session: Session,
) -> None:
    alice = _make_user(db_session, "alice_status3@example.com")
    ticket_id = _make_ticket(db_session, alice)

    set_ticket_status(ticket_id, TicketStatusUpdateRequest(status="Resolved"), db_session)
    detail = get_ticket(ticket_id, alice, db_session)

    assert detail.status == "Resolved"
