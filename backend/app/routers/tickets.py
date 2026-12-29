"""Ticket creation (US-006), the ticket queue (US-010) and ticket detail (US-009).

AC-015: a non-empty subject and description create the ticket as Open, linked to the
signed-in requester, with a creation timestamp.
AC-016: an empty subject or description is rejected by the request model (422) and
nothing is created.
AC-025: a signed-in agent opening the ticket queue sees every ticket's subject,
requester, status and last-updated time.
AC-026: filtering the queue by status returns only tickets with that status.

US-009's detail view also lists what was attached when the ticket was raised, so
creation accepts an optional `files` upload (multipart/form-data) alongside the plain
JSON body the original story's tests already send; each upload is stored through the
amazon_s3 seam and recorded as an Attachment (AC-023).
"""

from datetime import UTC, datetime
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request, UploadFile
from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, AGENT_ROLE, current_user, require_roles
from app.database import get_db
from app.errors import NOT_PERMITTED, NOT_SIGNED_IN, TICKET_ACCESS_DENIED, TICKET_NOT_FOUND
from app.integrations import amazon_s3
from app.models import Attachment, Ticket, TicketMessage, User
from app.schemas import (
    AttachmentResponse,
    ReplyCreateRequest,
    TicketCreateRequest,
    TicketDetailResponse,
    TicketListResponse,
    TicketMessageResponse,
    TicketResponse,
    TicketStatus,
    TicketStatusResponse,
    TicketStatusUpdateRequest,
    TicketSummary,
)
from app.services import notify_reply, post_reply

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


async def _parse_create_ticket_request(
    request: Request,
) -> tuple[TicketCreateRequest, list[UploadFile]]:
    """Reads a JSON body (US-006's original shape) or a multipart form that also
    carries file uploads (US-009), and validates the subject/description either way."""
    content_type = request.headers.get("content-type", "")
    files: list[UploadFile] = []
    if content_type.startswith("multipart/form-data"):
        form = await request.form()
        subject = form.get("subject", "")
        description = form.get("description", "")
        files = [item for item in form.getlist("files") if isinstance(item, UploadFile)]
        payload = {"subject": subject, "description": description}
    else:
        payload = await request.json()
    try:
        return TicketCreateRequest(**payload), files
    except ValidationError as exc:
        raise HTTPException(422, exc.errors()) from exc


def create_ticket(
    body: TicketCreateRequest,
    user: User,
    session: Session,
    files: list[UploadFile] | None = None,
) -> TicketResponse:
    now = datetime.now(UTC)
    ticket = Ticket(
        id=str(uuid4()),
        subject=body.subject,
        description=body.description,
        status="Open",
        requester_id=str(user.id),
        created_at=now,
        updated_at=now,
    )
    session.add(ticket)
    session.flush()
    for upload in files or []:
        content = upload.file.read()
        content_type = upload.content_type or "application/octet-stream"
        key = f"tickets/{ticket.id}/{upload.filename}"
        stored = amazon_s3.upload_document(key, content, content_type)
        session.add(
            Attachment(
                id=str(uuid4()),
                ticket_id=ticket.id,
                filename=upload.filename or "attachment",
                storage_key=stored["key"],
                created_at=datetime.now(UTC),
            )
        )
    session.flush()
    session.commit()
    return _to_response(ticket)


@router.post(
    "",
    status_code=201,
    responses={
        **NOT_SIGNED_IN.response(),
    },
)
async def create_ticket_endpoint(
    request: Request,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> TicketResponse:
    body, files = await _parse_create_ticket_request(request)
    return create_ticket(body, user, session, files=files)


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


@router.get(
    "",
    responses={
        **NOT_SIGNED_IN.response(),
    },
)
def list_tickets(
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
    status_filter: Annotated[TicketStatus | None, Query(alias="status")] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 10,
) -> TicketListResponse:
    """AC-025: agent/admin see every ticket; an end-user sees only their own.

    AC-026: `status` narrows the queue to tickets in that status.
    """
    query = select(Ticket, User.email).join(User, User.id == Ticket.requester_id)
    if user.role not in _STAFF_ROLES:
        query = query.where(Ticket.requester_id == str(user.id))
    if status_filter is not None:
        query = query.where(Ticket.status == status_filter)

    total = session.scalar(select(func.count()).select_from(query.subquery())) or 0

    rows = session.execute(
        query.order_by(Ticket.updated_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()

    items = [
        TicketSummary(
            id=str(ticket.id),
            subject=ticket.subject,
            requester_email=requester_email,
            status=ticket.status,
            updated_at=ticket.updated_at,
        )
        for ticket, requester_email in rows
    ]
    return TicketListResponse(items=items, total=total)


@router.patch(
    "/{ticket_id}/status",
    dependencies=[Depends(require_roles(AGENT_ROLE, ADMIN_ROLE))],
    responses={
        **NOT_SIGNED_IN.response(),
        **NOT_PERMITTED.response(),
        **TICKET_NOT_FOUND.response(),
    },
)
def update_ticket_status(
    ticket_id: Annotated[str, Path()],
    body: TicketStatusUpdateRequest,
    session: Annotated[Session, Depends(get_db)],
) -> TicketStatusResponse:
    """AC-029: an agent or admin changes a ticket's status, advancing its last-updated
    time; AC-030 makes the new status visible on every later read, by anyone allowed to
    view the ticket."""
    return set_ticket_status(ticket_id, body, session)


def set_ticket_status(
    ticket_id: str,
    body: TicketStatusUpdateRequest,
    session: Session,
) -> TicketStatusResponse:
    ticket = session.get(Ticket, ticket_id)
    if ticket is None:
        raise TICKET_NOT_FOUND.as_exception()

    ticket.status = body.status
    ticket.updated_at = datetime.now(UTC)
    session.commit()

    return TicketStatusResponse(
        id=str(ticket.id),
        status=ticket.status,
        updated_at=ticket.updated_at,
    )


@router.post(
    "/{ticket_id}/replies",
    status_code=201,
    responses={
        **NOT_SIGNED_IN.response(),
        **NOT_PERMITTED.response(),
        **TICKET_NOT_FOUND.response(),
    },
)
def create_reply(
    ticket_id: Annotated[str, Path()],
    body: ReplyCreateRequest,
    user: Annotated[User, Depends(require_roles(AGENT_ROLE, ADMIN_ROLE))],
    session: Annotated[Session, Depends(get_db)],
) -> TicketMessageResponse:
    """AC-027: an agent (or admin) posts a non-empty reply, appended to the ticket's
    thread with their identity and a timestamp.

    AC-028/NFR-009: saving the reply triggers a SendGrid notification to the ticket's
    end-user; a notification failure is recorded but never loses or hides the reply.
    """
    ticket = session.get(Ticket, ticket_id)
    if ticket is None:
        raise TICKET_NOT_FOUND.as_exception()

    message = post_reply(session, ticket, user, body.body)

    requester = session.get(User, ticket.requester_id)
    if requester is not None:
        notify_reply(session, ticket, requester, message)

    return TicketMessageResponse(
        id=str(message.id),
        author_id=str(message.author_id),
        body=message.body,
        created_at=message.created_at,
    )
