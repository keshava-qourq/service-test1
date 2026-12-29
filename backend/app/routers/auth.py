"""Signup: POST /auth/signup creates a Free end-user account and signs it in.

Logout: POST /auth/logout revokes the current session (AC-007)."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, current_session, ensure_user, find_user, issue_token
from app.database import get_db
from app.errors import EMAIL_ALREADY_REGISTERED, NOT_SIGNED_IN
from app.models import UserSession
from app.schemas import AuthUser, LogoutResponse, SignupRequest, SignupResponse

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post(
    "/signup",
    responses={
        **EMAIL_ALREADY_REGISTERED.response(),
    },
)
def signup(body: SignupRequest, session: Annotated[Session, Depends(get_db)]) -> SignupResponse:
    email = body.email.strip()
    if find_user(session, email) is not None:
        raise EMAIL_ALREADY_REGISTERED.as_exception()

    try:
        ensure_user(session, email=email, password=body.password, role=USER_ROLE)
        session.commit()
    except IntegrityError:
        # Two signups for the same email raced past the check above: the database's
        # unique constraint on email is what actually stops the duplicate.
        session.rollback()
        raise EMAIL_ALREADY_REGISTERED.as_exception() from None

    user = find_user(session, email)
    assert user is not None  # just created or found by the unique email above
    return SignupResponse(
        token=issue_token(session, user),
        user=AuthUser(id=str(user.id), email=user.email, role=user.role, plan=user.plan),
    )


@router.post(
    "/logout",
    responses={
        **NOT_SIGNED_IN.response(),
    },
)
def logout(
    user_session: Annotated[UserSession, Depends(current_session)],
    session: Annotated[Session, Depends(get_db)],
) -> LogoutResponse:
    user_session.revoked_at = datetime.now(UTC)
    session.commit()
    return LogoutResponse(ok=True)
