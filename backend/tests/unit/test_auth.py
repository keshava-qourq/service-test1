"""Unit tests for the signup logic (app/routers/auth.py, app/auth.py).

Each test builds its own in-memory SQLite database and session, and calls the route
function directly: no HTTP, no outside services, nothing from another test's run.
"""

from collections.abc import Iterator

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, find_user, verify_password
from app.database import Base
from app.routers.auth import signup
from app.schemas import SignupRequest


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


def _body(email: str, password: str = "Str0ngPass!1") -> SignupRequest:
    return SignupRequest(email=email, password=password)


def test_ac001_creates_free_end_user_account_and_signs_in(db_session: Session) -> None:
    response = signup(_body("dana.new@example.com"), db_session)

    assert response.token
    assert response.user.email == "dana.new@example.com"
    assert response.user.role == USER_ROLE
    assert response.user.plan == "Free"

    user = find_user(db_session, "dana.new@example.com")
    assert user is not None
    assert user.role == USER_ROLE
    assert user.plan == "Free"


def test_ac002_rejects_an_already_registered_email(db_session: Session) -> None:
    signup(_body("holly.existing@example.com"), db_session)

    with pytest.raises(HTTPException) as excinfo:
        signup(_body("holly.existing@example.com", "AnotherPass!3"), db_session)

    assert excinfo.value.status_code == 409
    users = db_session.query(find_user(db_session, "holly.existing@example.com").__class__).all()
    assert len(users) == 1


def test_ac003_stores_the_password_only_as_a_one_way_hash(db_session: Session) -> None:
    password = "Str0ngPass!4"
    response = signup(_body("ivan.new@example.com", password), db_session)

    assert password not in response.model_dump_json()
    user = find_user(db_session, "ivan.new@example.com")
    assert user is not None
    assert user.password_hash != password
    assert verify_password(password, user.password_hash)
