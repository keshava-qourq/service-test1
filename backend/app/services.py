"""The backing services this application is configured to reach, and ticket-reply logic.

The SERVICES map tells the health check what the running deployment can reach. The
reply functions back POST /tickets/{id}/replies (US-011): `post_reply` saves the reply
to the thread (AC-027); `notify_reply` tells the ticket's end-user through the SendGrid
seam and, per NFR-009, never lets a failed notification lose or hide the reply: the
failure is recorded as a NotificationFailure row instead of being raised.
"""

import os
from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy.orm import Session

from app.integrations import sendgrid
from app.models import NotificationFailure, Ticket, TicketMessage, User

SERVICES = {
    "redis-queue": "REDIS_URL",
    "meilisearch": "MEILI_URL",
}


def configured_services() -> dict[str, bool]:
    """Each service mapped to whether its connection variable is set."""
    return {name: bool(os.getenv(var)) for name, var in SERVICES.items()}


def post_reply(session: Session, ticket: Ticket, author: User, body: str) -> TicketMessage:
    """AC-027: append a reply to the ticket's thread with the author's identity and a
    timestamp, visible to the end-user through GET /tickets/{id}."""
    now = datetime.now(UTC)
    message = TicketMessage(
        id=str(uuid4()),
        ticket_id=ticket.id,
        author_id=str(author.id),
        body=body,
        created_at=now,
    )
    session.add(message)
    ticket.updated_at = now
    session.flush()
    session.commit()
    return message


def notify_reply(session: Session, ticket: Ticket, requester: User, message: TicketMessage) -> None:
    """AC-028: notify the ticket's end-user through SendGrid that an agent replied.

    NFR-009: a SendGrid outage or error never loses or hides the reply (already saved
    by `post_reply`, committed before this runs); the failure is recorded instead of
    being raised.
    """
    try:
        sendgrid.send_reply_notification(
            to_email=requester.email,
            ticket_id=ticket.id,
            ticket_subject=ticket.subject,
        )
    except Exception as exc:
        session.add(
            NotificationFailure(
                id=str(uuid4()),
                ticket_id=ticket.id,
                ticket_message_id=message.id,
                recipient_email=requester.email,
                reason=str(exc)[:500],
                created_at=datetime.now(UTC),
            )
        )
        session.commit()
