"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from pydantic import Field

from app.api_model import ApiModel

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
