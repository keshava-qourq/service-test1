"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from datetime import datetime
from typing import Literal

from pydantic import Field

from app.api_model import ApiModel

# The three roles a user account can hold (AC-013). Kept in sync with the role
# constants in app/auth.py (ADMIN_ROLE, AGENT_ROLE, USER_ROLE).
UserRole = Literal["end-user", "agent", "admin"]

# A pragmatic email format check: local part, "@", a domain with a dot. Plain `str`
# rather than pydantic's `EmailStr` because that type needs the `email-validator`
# package, which this project does not depend on.
_EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class StubResponse(ApiModel):
    """What a generated route returns until someone implements it.

    A stub that returns a typed body rather than raising keeps the service
    startable and its OpenAPI document complete, so the frontend can be built
    against the agreed shape while the handlers are still being written.
    """

    endpoint: str
    status: str = "not_implemented"
    detail: str = "Scaffolded from the approved API spec; no behaviour yet."


class SignupRequest(ApiModel):
    """POST /auth/signup body: the email and password a prospective user chooses."""

    email: str = Field(pattern=_EMAIL_PATTERN)
    password: str = Field(min_length=8)


class AuthUser(ApiModel):
    """An authenticated account, never including the password. Shared by signup and login."""

    id: str
    email: str
    role: str
    plan: str


class SignupResponse(ApiModel):
    """POST /auth/signup success: a bearer token (the user is signed in) and the account."""

    token: str
    user: AuthUser


class LoginRequest(ApiModel):
    """POST /auth/login body: the email and password of an existing account."""

    email: str
    password: str


class LoginResponse(ApiModel):
    """POST /auth/login success: a bearer token (the user is signed in) and the account."""

    token: str
    user: AuthUser


class LogoutResponse(ApiModel):
    """POST /auth/logout success: confirms the current session was ended."""

    ok: bool = True


class UserSummary(ApiModel):
    """One row of the admin user list, and the shape PATCH /users/{id} returns (AC-012)."""

    id: str
    email: str
    role: UserRole
    is_active: bool


class UserListResponse(ApiModel):
    """GET /users success: every account, each with its email, role and active status."""

    items: list[UserSummary]
    total: int


class UserUpdateRequest(ApiModel):
    """PATCH /users/{id} body: the admin sends the field(s) they are changing.

    Both are optional so an admin can change only the role, or only the active
    status, in one call (AC-013, AC-014).
    """

    role: UserRole | None = None
    is_active: bool | None = None


# The ticket's lifecycle status (US-006). Created as Open; later stories add the other
# transitions, but the field is declared here so every response already carries it.
TicketStatus = Literal["Open", "In Progress", "Resolved", "Closed"]


class TicketCreateRequest(ApiModel):
    """POST /tickets body: the subject and description an end-user raises a ticket with.

    Both must be non-empty (AC-016). Attachments (AC-017, AC-018) travel alongside this
    body as a multipart `files` field, so they are not modelled here as a pydantic field.
    """

    subject: str = Field(min_length=1)
    description: str = Field(min_length=1)


class TicketResponse(ApiModel):
    """POST /tickets success: the created ticket, Open and linked to its requester (AC-015)."""

    id: str
    subject: str
    description: str
    status: TicketStatus
    requester_id: str
    created_at: datetime


class AttachmentResponse(ApiModel):
    """One file attached to a ticket, listed in its detail (AC-023)."""

    id: str
    filename: str


class AttachmentDownloadResponse(ApiModel):
    """GET /attachments/{id}/download success: a time-limited S3 download URL (AC-019)."""

    download_url: str
    expires_at: datetime


class TicketMessageResponse(ApiModel):
    """One message of a ticket's thread, with its author and when it was sent (AC-023)."""

    id: str
    author_id: str
    body: str
    created_at: datetime


class TicketDetailResponse(ApiModel):
    """GET /tickets/{id} success: the ticket's subject, description, status, attachments and
    ordered message thread (AC-023)."""

    id: str
    subject: str
    description: str
    status: TicketStatus
    requester_id: str
    created_at: datetime
    attachments: list[AttachmentResponse]
    messages: list[TicketMessageResponse]


class ReplyCreateRequest(ApiModel):
    """POST /tickets/{id}/replies body: the agent's non-empty reply text (AC-027).

    Attachments (AC-017, AC-018) travel alongside this body as a multipart `files`
    field, so they are not modelled here as a pydantic field.
    """

    body: str = Field(min_length=1)


class TicketStatusUpdateRequest(ApiModel):
    """PATCH /tickets/{id}/status body: the new lifecycle status (AC-029)."""

    status: TicketStatus


class TicketStatusResponse(ApiModel):
    """PATCH /tickets/{id}/status success: the ticket's new status and when it changed
    (AC-029, AC-030)."""

    id: str
    status: TicketStatus
    updated_at: datetime


class TicketSummary(ApiModel):
    """One row of the ticket queue (AC-025): subject, requester, status and last-updated time."""

    id: str
    subject: str
    requester_email: str
    status: TicketStatus
    updated_at: datetime


class TicketListResponse(ApiModel):
    """GET /tickets success: the queue, optionally filtered by status (AC-026), and its total."""

    items: list[TicketSummary]
    total: int
