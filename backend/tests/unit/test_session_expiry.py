"""Unit tests for session inactivity expiry (app/auth.py).

Each test builds its own in-memory SQLite database and session, and calls the auth
helpers directly: no HTTP, no outside services, nothing from another test's run.
"""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, current_session, ensure_user, find_user, issue_token
from app.database import Base
from app.models import UserSession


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


def _backdate_last_seen(db_session: Session, minutes: int) -> None:
    user_session = db_session.query(UserSession).one()
    user_session.last_seen_at = datetime.now(UTC) - timedelta(minutes=minutes)
    db_session.commit()


def test_ac008_session_expires_past_the_configured_inactivity_lifetime(
    db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("SESSION_INACTIVITY_MINUTES", "30")
    token = _signed_in_token(db_session, "bob.idle@example.com", "Secret234!")
    _backdate_last_seen(db_session, 31)

    with pytest.raises(HTTPException) as excinfo:
        current_session(_creds(token), db_session)

    assert excinfo.value.status_code == 401


def test_ac008_session_within_the_configured_inactivity_lifetime_still_works(
    db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("SESSION_INACTIVITY_MINUTES", "30")
    token = _signed_in_token(db_session, "ok.active@example.com", "Secret234!")
    _backdate_last_seen(db_session, 5)

    user_session = current_session(_creds(token), db_session)

    assert user_session.revoked_at is None


def test_ac008_a_request_touches_last_seen_at_resetting_the_clock(
    db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("SESSION_INACTIVITY_MINUTES", "30")
    token = _signed_in_token(db_session, "touch.user@example.com", "Secret234!")
    _backdate_last_seen(db_session, 25)

    current_session(_creds(token), db_session)
    user_session = db_session.query(UserSession).one()
    last_seen = user_session.last_seen_at
    if last_seen.tzinfo is None:
        last_seen = last_seen.replace(tzinfo=UTC)

    assert datetime.now(UTC) - last_seen < timedelta(minutes=1)
