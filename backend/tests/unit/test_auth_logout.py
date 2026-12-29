"""Unit tests for logout and session revocation (app/auth.py, app/routers/auth.py).

Each test builds its own in-memory SQLite database and session, and calls the auth
helpers and route function directly: no HTTP, no outside services, nothing from
another test's run.
"""

from collections.abc import Iterator

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, current_session, ensure_user, find_user, issue_token
from app.database import Base
from app.routers.auth import logout


@pytest.fixture
def db_session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    session = Session(bind=engine)
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


def _creds(token: str) -> HTTPAuthorizationCredentials:
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)


def _signed_in_token(db_session: Session, email: str, password: str) -> str:
    ensure_user(db_session, email=email, password=password, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_token(db_session, user)
    db_session.commit()
    return token


def test_ac007_logout_revokes_the_session(db_session: Session) -> None:
    token = _signed_in_token(db_session, "logout.user1@example.com", "Passw0rd!1")

    user_session = current_session(_creds(token), db_session)
    response = logout(user_session, db_session)

    assert response.ok is True
    assert user_session.revoked_at is not None


def test_ac007_a_revoked_session_no_longer_grants_access(db_session: Session) -> None:
    token = _signed_in_token(db_session, "logout.user2@example.com", "Passw0rd!1")
    user_session = current_session(_creds(token), db_session)
    logout(user_session, db_session)

    with pytest.raises(HTTPException) as excinfo:
        current_session(_creds(token), db_session)

    assert excinfo.value.status_code == 401


def test_ac007_no_token_is_refused_with_401(db_session: Session) -> None:
    with pytest.raises(HTTPException) as excinfo:
        current_session(None, db_session)

    assert excinfo.value.status_code == 401
