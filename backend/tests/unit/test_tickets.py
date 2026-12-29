"""Unit tests for ticket creation (app/routers/tickets.py).

AC-015: a non-empty subject and description create the ticket as Open, linked to the
requester, with a creation timestamp.
AC-016: an empty subject or description is rejected by validation and nothing is created.
"""

from collections.abc import Iterator

import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.database import Base
from app.models import Ticket
from app.routers.tickets import create_ticket
from app.schemas import TicketCreateRequest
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


def _make_user(db_session: Session, email: str) -> object:
    pw = strong_password()
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    db_session.commit()
    user = find_user(db_session, email)
    assert user is not None
    return user


def test_ac015_creates_ticket_as_open_linked_to_requester_with_timestamp(
    db_session: Session,
) -> None:
    user = _make_user(db_session, "alice@example.com")
    body = TicketCreateRequest(
        subject="Cannot access my account",
        description="I have tried logging in multiple times since yesterday.",
    )

    response = create_ticket(body, user, db_session)

    assert response.status == "Open"
    assert response.requester_id == str(user.id)
    assert response.subject == "Cannot access my account"
    assert response.created_at is not None
    stored = db_session.scalar(select(Ticket).where(Ticket.id == response.id))
    assert stored is not None
    assert stored.status == "Open"
    assert stored.requester_id == str(user.id)


def test_ac016_rejects_an_empty_subject(db_session: Session) -> None:
    with pytest.raises(ValidationError):
        TicketCreateRequest(subject="", description="The app crashes when I click save.")

    assert db_session.scalar(select(Ticket)) is None


def test_ac016_rejects_an_empty_description(db_session: Session) -> None:
    with pytest.raises(ValidationError):
        TicketCreateRequest(subject="App crash", description="")

    assert db_session.scalar(select(Ticket)) is None
