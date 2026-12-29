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

from app.auth import ADMIN_ROLE, AGENT_ROLE, USER_ROLE, ensure_user, find_user
from app.database import Base
from app.models import Ticket
from app.routers.tickets import create_ticket, list_tickets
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


def _make_user(db_session: Session, email: str, role: str = USER_ROLE) -> object:
    pw = strong_password()
    ensure_user(db_session, email=email, password=pw, role=role)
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


def test_ac025_agent_sees_every_ticket_with_subject_requester_status_and_updated_at(
    db_session: Session,
) -> None:
    alice = _make_user(db_session, "alice2@example.com")
    bob = _make_user(db_session, "bob2@example.com")
    agent = _make_user(db_session, "agent1@example.com", role=AGENT_ROLE)
    create_ticket(
        TicketCreateRequest(subject="Alice's issue", description="Something is broken."),
        alice,
        db_session,
    )
    create_ticket(
        TicketCreateRequest(subject="Bob's issue", description="Something else is broken."),
        bob,
        db_session,
    )

    result = list_tickets(agent, db_session, status_filter=None, page=1, page_size=10)

    assert result.total == 2
    subjects = {item.subject for item in result.items}
    assert subjects == {"Alice's issue", "Bob's issue"}
    assert {item.requester_email for item in result.items} == {
        "alice2@example.com",
        "bob2@example.com",
    }
    for item in result.items:
        assert item.status == "Open"
        assert item.updated_at is not None


def test_ac025_end_user_sees_only_their_own_tickets(db_session: Session) -> None:
    alice = _make_user(db_session, "alice3@example.com")
    bob = _make_user(db_session, "bob3@example.com")
    create_ticket(
        TicketCreateRequest(subject="Alice's issue", description="Something is broken."),
        alice,
        db_session,
    )
    create_ticket(
        TicketCreateRequest(subject="Bob's issue", description="Something else is broken."),
        bob,
        db_session,
    )

    result = list_tickets(alice, db_session, status_filter=None, page=1, page_size=10)

    assert result.total == 1
    assert result.items[0].subject == "Alice's issue"


def test_ac026_filters_the_queue_by_status(db_session: Session) -> None:
    alice = _make_user(db_session, "alice4@example.com")
    admin = _make_user(db_session, "admin1@example.com", role=ADMIN_ROLE)
    created = create_ticket(
        TicketCreateRequest(subject="Alice's issue", description="Something is broken."),
        alice,
        db_session,
    )
    create_ticket(
        TicketCreateRequest(subject="Another issue", description="Yet another thing broken."),
        alice,
        db_session,
    )
    ticket = db_session.get(Ticket, created.id)
    assert ticket is not None
    ticket.status = "In Progress"
    db_session.commit()

    result = list_tickets(admin, db_session, status_filter="In Progress", page=1, page_size=10)

    assert result.total == 1
    assert result.items[0].subject == "Alice's issue"
    assert result.items[0].status == "In Progress"
