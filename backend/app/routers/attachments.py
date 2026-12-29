"""Attachment download (US-007.2): a time-limited S3 download URL for a ticket's
attachment, restricted to a caller who may access that ticket (AC-019).
"""

from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, AGENT_ROLE, current_user
from app.database import get_db
from app.errors import ATTACHMENT_ACCESS_DENIED, ATTACHMENT_NOT_FOUND, NOT_SIGNED_IN
from app.integrations import amazon_s3
from app.models import Attachment, Ticket, User
from app.schemas import AttachmentDownloadResponse

_STAFF_ROLES = {AGENT_ROLE, ADMIN_ROLE}
_DOWNLOAD_EXPIRES_SECONDS = 15 * 60

router = APIRouter(prefix="/attachments", tags=["Attachments"])


@router.get(
    "/{attachment_id}/download",
    responses={
        **NOT_SIGNED_IN.response(),
        **ATTACHMENT_ACCESS_DENIED.response(),
        **ATTACHMENT_NOT_FOUND.response(),
    },
)
def download_attachment(
    attachment_id: Annotated[str, Path()],
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> AttachmentDownloadResponse:
    """AC-019: a caller who may access the attachment's ticket (its requester, or an
    agent/admin) gets a time-limited S3 download URL; anyone else is refused with 403.
    """
    attachment = session.get(Attachment, attachment_id)
    if attachment is None:
        raise ATTACHMENT_NOT_FOUND.as_exception()
    ticket = session.get(Ticket, attachment.ticket_id)
    if ticket is None:
        raise ATTACHMENT_NOT_FOUND.as_exception()
    if user.role not in _STAFF_ROLES and ticket.requester_id != str(user.id):
        raise ATTACHMENT_ACCESS_DENIED.as_exception()

    download_url = amazon_s3.generate_download_url(
        attachment.storage_key, _DOWNLOAD_EXPIRES_SECONDS
    )
    return AttachmentDownloadResponse(
        download_url=download_url,
        expires_at=datetime.now(UTC) + timedelta(seconds=_DOWNLOAD_EXPIRES_SECONDS),
    )
