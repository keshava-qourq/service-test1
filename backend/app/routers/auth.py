"""Signup: POST /auth/signup creates a Free end-user account and signs it in."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user, issue_token
from app.database import get_db
from app.errors import EMAIL_ALREADY_REGISTERED
from app.schemas import SignupRequest, SignupResponse, SignupUser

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
        token=issue_token(user),
        user=SignupUser(id=str(user.id), email=user.email, role=user.role, plan=user.plan),
    )
