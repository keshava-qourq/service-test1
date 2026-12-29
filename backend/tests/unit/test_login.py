"""Unit tests for the login logic (app/auth.py).

Each test builds its own in-memory SQLite database and session, and calls the route
function directly: no HTTP, no outside services, nothing from another test's run.
"""

from collections.abc import Iterator

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, login
from app.database import Base
from app.models import User
from app.schemas import LoginRequest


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


def _register(db_session: Session, email: str, password: str, *, active: bool = True) -> None:
    ensure_user(db_session, email=email, password=password, role=USER_ROLE)
    if not active:
        user = db_session.query(User).filter(User.email == email).one()
        user.is_active = False
        db_session.flush()


def test_ac004_correct_credentials_authenticate_and_return_the_account(
    db_session: Session,
) -> None:
    _register(db_session, "alice@example.com", "P@ssw0rd1")

    response = login(LoginRequest(email="alice@example.com", password="P@ssw0rd1"), db_session)

    assert response.token
    assert response.user.email == "alice@example.com"
    assert response.user.role == USER_ROLE
    assert response.user.plan == "Free"


def test_ac005_wrong_password_is_rejected_with_the_generic_message(db_session: Session) -> None:
    _register(db_session, "carol@example.com", "CorrectPass1")

    with pytest.raises(HTTPException) as excinfo:
        login(LoginRequest(email="carol@example.com", password="WrongPass9"), db_session)

    assert excinfo.value.status_code == 401


def test_nfr003_unknown_email_gets_the_identical_generic_error_as_wrong_password(
    db_session: Session,
) -> None:
    _register(db_session, "dave@example.com", "CorrectPass1")

    with pytest.raises(HTTPException) as wrong_password:
        login(LoginRequest(email="dave@example.com", password="WrongPass9"), db_session)
    with pytest.raises(HTTPException) as unknown_email:
        login(LoginRequest(email="unknown-user-07@example.com", password="AnyPass123"), db_session)

    assert wrong_password.value.status_code == unknown_email.value.status_code == 401
    assert wrong_password.value.detail == unknown_email.value.detail


def test_ac006_deactivated_account_login_is_rejected_as_not_active(db_session: Session) -> None:
    _register(db_session, "erin@example.com", "ErinPass1", active=False)

    with pytest.raises(HTTPException) as excinfo:
        login(LoginRequest(email="erin@example.com", password="ErinPass1"), db_session)

    assert excinfo.value.status_code == 403
