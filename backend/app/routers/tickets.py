"""Ticket creation (US-006): an end-user raises a ticket with a subject and description.

AC-015: a non-empty subject and description create the ticket as Open, linked to the
signed-in requester, with a creation timestamp.
AC-016: an empty subject or description is rejected by the request model (422) and
nothing is created.
"""

from datetime import UTC, datetime
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, Path
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, AGENT_ROLE, current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN, TICKET_ACCESS_DENIED, TICKET_NOT_FOUND
from app.models import Attachment, Ticket, TicketMessage, User
from app.schemas import (
    AttachmentResponse,
    TicketCreateRequest,
    TicketDetailResponse,
    TicketMessageResponse,
    TicketResponse,
)

_STAFF_ROLES = {AGENT_ROLE, ADMIN_ROLE}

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


@router.get(
    "/{ticket_id}",
    responses={
        **NOT_SIGNED_IN.response(),
        **TICKET_ACCESS_DENIED.response(),
        **TICKET_NOT_FOUND.response(),
    },
)
def get_ticket(
    ticket_id: Annotated[str, Path()],
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> TicketDetailResponse:
    ticket = session.get(Ticket, ticket_id)
    if ticket is None:
        raise TICKET_NOT_FOUND.as_exception()
    if user.role not in _STAFF_ROLES and ticket.requester_id != str(user.id):
        # NFR-005 / AC-024: an end-user may only open a ticket they raised; agents and
        # admins may open any ticket.
        raise TICKET_ACCESS_DENIED.as_exception()

    attachments = session.scalars(
        select(Attachment).where(Attachment.ticket_id == ticket.id).order_by(Attachment.created_at)
    ).all()
    messages = session.scalars(
        select(TicketMessage)
        .where(TicketMessage.ticket_id == ticket.id)
        .order_by(TicketMessage.created_at)
    ).all()

    return TicketDetailResponse(
        id=str(ticket.id),
        subject=ticket.subject,
        description=ticket.description,
        status=ticket.status,
        requester_id=str(ticket.requester_id),
        created_at=ticket.created_at,
        attachments=[AttachmentResponse(id=str(a.id), filename=a.filename) for a in attachments],
        messages=[
            TicketMessageResponse(
                id=str(m.id),
                author_id=str(m.author_id),
                body=m.body,
                created_at=m.created_at,
            )
            for m in messages
        ],
    )
