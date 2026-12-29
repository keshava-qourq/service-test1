"""Sign-in: an email and a password in, a bearer token out.

Part of the scaffold's test kit, so the seed script, the signed-in test client and the
smoke check have a real login from the first commit. The frontend and the API are on
different origins once deployed, so the token travels in the response body and comes back
as `Authorization: Bearer <token>`, never as a cookie.

JWT_SECRET_KEY signs the tokens. Without it (local runs, tests) a random key is made per
process, so tokens stop working on restart: fine anywhere except a deployed app, where the
platform always sets it.
"""

import os
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any
from uuid import uuid4

import bcrypt
import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api_model import ApiModel
from app.database import get_db
from app.errors import ACCOUNT_NOT_ACTIVE, INVALID_CREDENTIALS, NOT_PERMITTED, NOT_SIGNED_IN
from app.models import User, UserSession
from app.schemas import AuthUser, LoginRequest, LoginResponse

ADMIN_ROLE = "admin"
AGENT_ROLE = "agent"
USER_ROLE = "end-user"
FREE_PLAN = "Free"
TOKEN_LIFETIME = timedelta(hours=12)
# AC-008: a session not used for this long is treated as expired. Configurable (rather
# than a bare constant) so the test environment can set a short lifetime instead of
# waiting out a real 30 minutes; a deployment that wants a different policy sets it too.
_DEFAULT_INACTIVITY_MINUTES = 30

_ALGORITHM = "HS256"
_SECRET = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(32)
_bearer = HTTPBearer(auto_error=False)
# The users table may come from the approved data model, so its key is read, not assumed:
# an integer key is made by the database, a text key here.
_KEY_COLUMN = User.__mapper__.primary_key[0]
_KEY = User.__mapper__.get_property_by_column(_KEY_COLUMN).key

router = APIRouter(prefix="/auth", tags=["Auth"])


class CurrentUser(ApiModel):
    id: str
    email: str
    role: str


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:  # not a bcrypt hash
        return False


def find_user(session: Session, email: str) -> User | None:
    return session.scalars(select(User).where(User.email == email)).first()


def ensure_user(
    session: Session, *, email: str, password: str, role: str, plan: str = FREE_PLAN
) -> bool:
    """Create the user unless one with this email exists. True when it was created."""
    if find_user(session, email) is not None:
        return False
    values: dict[str, Any] = {
        "email": email,
        "password_hash": hash_password(password),
        "role": role,
        "plan": plan,
    }
    if _KEY_COLUMN.type.python_type is str:
        values[_KEY] = str(uuid4())
    session.add(User(**values))
    session.flush()
    return True


def _inactivity_lifetime() -> timedelta:
    raw = os.getenv("SESSION_INACTIVITY_MINUTES")
    if raw:
        try:
            return timedelta(minutes=float(raw))
        except ValueError:
            pass
    return timedelta(minutes=_DEFAULT_INACTIVITY_MINUTES)


def issue_token(session: Session, user: User) -> str:
    """Starts a new tracked session (a `sessions` row) for `user` and returns its token.

    The token carries the session's id (`sid`), not only the user's: logout (AC-007)
    revokes that one row, and every later request to this token is checked against it
    (AC-008), without touching any other session the same user has open elsewhere.
    """
    now = datetime.now(UTC)
    user_session = UserSession(id=str(uuid4()), user_id=str(getattr(user, _KEY)), last_seen_at=now)
    session.add(user_session)
    session.flush()
    claims = {
        "sub": str(getattr(user, _KEY)),
        "sid": user_session.id,
        "role": user.role,
        "iat": now,
        "exp": now + TOKEN_LIFETIME,
    }
    return jwt.encode(claims, _SECRET, algorithm=_ALGORITHM)


def _refused() -> HTTPException:
    return HTTPException(
        NOT_SIGNED_IN.status_code,
        NOT_SIGNED_IN.message,
        headers={"WWW-Authenticate": "Bearer"},
    )


def current_session(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> UserSession:
    """The signed-in session row: not revoked (AC-007) and not idle past the configured
    inactivity lifetime (AC-008). Touches `last_seen_at` and commits, so the lifetime
    is measured from the most recent request, not from login."""
    if credentials is None:
        raise _refused()
    try:
        claims = jwt.decode(credentials.credentials, _SECRET, algorithms=[_ALGORITHM])
        session_id = claims["sid"]
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        raise _refused() from None
    user_session = session.get(UserSession, session_id)
    if user_session is None or user_session.revoked_at is not None:
        raise _refused()
    now = datetime.now(UTC)
    last_seen = user_session.last_seen_at
    if last_seen.tzinfo is None:
        last_seen = last_seen.replace(tzinfo=UTC)
    if last_seen + _inactivity_lifetime() < now:
        raise _refused()
    user_session.last_seen_at = now
    session.commit()
    return user_session


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> User:
    """The signed-in user. Add `Depends(current_user)` to any route that needs one."""
    user_session = current_session(credentials, session)
    key = _KEY_COLUMN.type.python_type(user_session.user_id)
    user = session.get(User, key)
    if user is None or not user.is_active:
        # A deactivated account's existing token stays structurally valid, so its
        # sessions are revoked by re-checking `is_active` on every request (NFR-002,
        # AC-014) rather than by tracking tokens.
        raise _refused()
    return user


def require_roles(*roles: str) -> Any:
    """A dependency that admits only the given roles.

    `Depends(current_user)` already turns an unauthenticated request into 401 (AC-011).
    This adds the 403 for a signed-in user whose role is not one of `roles` (AC-009,
    AC-010): `Depends(require_roles(ADMIN_ROLE))` for an admin-only route,
    `Depends(require_roles(AGENT_ROLE, ADMIN_ROLE))` for an agent-or-admin one.
    """
    allowed = set(roles)

    def check(user: Annotated[User, Depends(current_user)]) -> User:
        if user.role not in allowed:
            raise NOT_PERMITTED.as_exception()
        return user

    return check


@router.post(
    "/login",
    responses={
        **INVALID_CREDENTIALS.response(),
        **ACCOUNT_NOT_ACTIVE.response(),
    },
)
def login(body: LoginRequest, session: Annotated[Session, Depends(get_db)]) -> LoginResponse:
    user = find_user(session, body.email.strip())
    if user is None or not verify_password(body.password, user.password_hash or ""):
        # Generic on purpose (NFR-003): the same error, status and wording whether the
        # email does not exist or the password is wrong, so neither reveals the other.
        raise INVALID_CREDENTIALS.as_exception()
    if not user.is_active:
        raise ACCOUNT_NOT_ACTIVE.as_exception()
    return LoginResponse(
        token=issue_token(session, user),
        user=AuthUser(
            id=str(getattr(user, _KEY)), email=user.email, role=user.role, plan=user.plan
        ),
    )


@router.get("/me")
def me(user: Annotated[User, Depends(current_user)]) -> CurrentUser:
    return CurrentUser(id=str(getattr(user, _KEY)), email=user.email, role=user.role)
