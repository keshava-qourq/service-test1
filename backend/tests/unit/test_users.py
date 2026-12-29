"""Unit tests for admin user management (app/routers/users.py, app/auth.py).

AC-012: the list shows each user's email, role and active status.
AC-013: a role change takes effect immediately (no re-login) and validates its target.
AC-014: deactivation blocks login and revokes the user's existing session.
"""

from collections.abc import Iterator

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import (
    ADMIN_ROLE,
    AGENT_ROLE,
    USER_ROLE,
    current_user,
    ensure_user,
    find_user,
    issue_token,
)
from app.database import Base
from app.routers.users import list_users, update_user
from app.schemas import UserUpdateRequest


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


def _make(db_session: Session, email: str, role: str, *, active: bool = True) -> str:
    ensure_user(db_session, email=email, password="Passw0rd!1", role=role)
    db_session.commit()
    user = find_user(db_session, email)
    assert user is not None
    if not active:
        user.is_active = active
        db_session.commit()
    return str(user.id)


def test_ac012_list_shows_email_role_and_active_status(db_session: Session) -> None:
    _make(db_session, "sofia@example.com", USER_ROLE, active=True)
    _make(db_session, "marco@example.com", AGENT_ROLE, active=False)

    response = list_users(db_session, page=1, page_size=10)

    by_email = {item.email: item for item in response.items}
    assert by_email["sofia@example.com"].role == USER_ROLE
    assert by_email["sofia@example.com"].is_active is True
    assert by_email["marco@example.com"].role == AGENT_ROLE
    assert by_email["marco@example.com"].is_active is False
    assert response.total == 2


def test_ac013_role_change_takes_effect_immediately(db_session: Session) -> None:
    user_id = _make(db_session, "noah@example.com", USER_ROLE)

    response = update_user(user_id, UserUpdateRequest(role=ADMIN_ROLE), db_session)

    assert response.role == ADMIN_ROLE
    stored = db_session.get(find_user(db_session, "noah@example.com").__class__, user_id)
    assert stored.role == ADMIN_ROLE


def test_ac013_role_change_on_unknown_user_is_404(db_session: Session) -> None:
    with pytest.raises(HTTPException) as excinfo:
        update_user("nonexistent-999", UserUpdateRequest(role=AGENT_ROLE), db_session)

    assert excinfo.value.status_code == 404


def test_ac014_deactivating_a_user_is_reflected_immediately(db_session: Session) -> None:
    user_id = _make(db_session, "elena@example.com", ADMIN_ROLE)

    response = update_user(user_id, UserUpdateRequest(is_active=False), db_session)

    assert response.is_active is False


def test_ac014_deactivation_on_unknown_user_is_404(db_session: Session) -> None:
    with pytest.raises(HTTPException) as excinfo:
        update_user("nonexistent-888", UserUpdateRequest(is_active=False), db_session)

    assert excinfo.value.status_code == 404


def test_ac014_a_deactivated_users_existing_session_no_longer_grants_access(
    db_session: Session,
) -> None:
    user_id = _make(db_session, "dana@example.com", USER_ROLE)
    user = find_user(db_session, "dana@example.com")
    assert user is not None
    token = issue_token(db_session, user)
    update_user(user_id, UserUpdateRequest(is_active=False), db_session)
    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    with pytest.raises(HTTPException) as excinfo:
        current_user(credentials, db_session)

    assert excinfo.value.status_code == 401
