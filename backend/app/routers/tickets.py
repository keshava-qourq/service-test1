"""Ticket creation (US-006): an end-user raises a ticket with a subject and description.

AC-015: a non-empty subject and description create the ticket as Open, linked to the
signed-in requester, with a creation timestamp.
AC-016: an empty subject or description is rejected by the request model (422) and
nothing is created.
"""

from datetime import UTC, datetime
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN
from app.models import Ticket, User
from app.schemas import TicketCreateRequest, TicketResponse

router = APIRouter(prefix="/tickets", tags=["Tickets"])


def _to_response(ticket: Ticket) -> TicketResponse:
    return TicketResponse(
        id=str(ticket.id),
        subject=ticket.subject,
        description=ticket.description,
        status=ticket.status,
        requester_id=str(ticket.requester_id),
        created_at=ticket.created_at,
    )


@router.post(
    "",
    status_code=201,
    responses={
        **NOT_SIGNED_IN.response(),
    },
)
def create_ticket(
    body: TicketCreateRequest,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> TicketResponse:
    ticket = Ticket(
        id=str(uuid4()),
        subject=body.subject,
        description=body.description,
        status="Open",
        requester_id=str(user.id),
        created_at=datetime.now(UTC),
    )
    session.add(ticket)
    session.flush()
    session.commit()
    return _to_response(ticket)
