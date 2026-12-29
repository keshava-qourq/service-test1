"""Sign-in, proved on the test database. Part of the scaffold's test kit.

The `auth_client` fixture (tests/conftest.py) signs in the same way, so a failure here
explains a failure in every test that uses it.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.models import User
from app.seed import seed
from tests.helpers import strong_password


def test_a_signed_in_user_reads_their_profile(auth_client: TestClient) -> None:
    response = auth_client.get("/auth/me")

    assert response.status_code == 200
    assert response.json()["role"] == USER_ROLE


def test_without_a_token_the_profile_is_refused(client: TestClient) -> None:
    assert client.get("/auth/me").status_code == 401


def _email() -> str:
    """A new address per test: the database may already hold users the app seeded."""
    return f"kit-{uuid4().hex[:12]}@example.com"


def test_a_wrong_password_is_refused(client: TestClient, db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=secrets.token_urlsafe(), role=USER_ROLE)

    response = client.post(
        "/auth/login", json={"email": email, "password": secrets.token_urlsafe()}
    )

    assert response.status_code == 401


def test_the_seed_makes_its_users_once(db_session: Session) -> None:
    settings = {
        "BOOTSTRAP_ADMIN_EMAIL": _email(),
        "BOOTSTRAP_ADMIN_PASSWORD": secrets.token_urlsafe(),
        "SMOKE_TEST_EMAIL": _email(),
        "SMOKE_TEST_PASSWORD": secrets.token_urlsafe(),
    }

    assert seed(db_session, settings) == 2
    assert seed(db_session, settings) == 0


def test_tc025_successful_signup_creates_a_free_end_user_account(client: TestClient) -> None:
    pw = strong_password()

    response = client.post("/auth/signup", json={"email": "dana.new@example.com", "password": pw})

    assert response.status_code == 200
    body = response.json()
    assert body["token"]
    assert body["user"]["email"] == "dana.new@example.com"
    assert body["user"]["role"] == USER_ROLE
    assert body["user"]["plan"].lower() == "free"

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {body['token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == "dana.new@example.com"


def test_tc026_signup_rejected_when_password_is_below_minimum_length(
    client: TestClient,
) -> None:
    response = client.post(
        "/auth/signup", json={"email": "ed.new@example.com", "password": "abc12"}
    )

    assert response.status_code == 422


def test_tc029_signup_rejected_for_a_malformed_email_address(client: TestClient) -> None:
    pw = strong_password()

    response = client.post("/auth/signup", json={"email": "not-an-email", "password": pw})

    assert response.status_code == 422


def test_tc031_signup_rejected_for_an_email_already_registered(client: TestClient) -> None:
    first_pw = strong_password()
    first = client.post(
        "/auth/signup",
        json={"email": "holly.existing@example.com", "password": first_pw},
    )
    assert first.status_code == 200

    second_pw = strong_password()
    second = client.post(
        "/auth/signup",
        json={"email": "holly.existing@example.com", "password": second_pw},
    )

    assert second.status_code == 409

    login = client.post(
        "/auth/login", json={"email": "holly.existing@example.com", "password": first_pw}
    )
    assert login.status_code == 200


def test_tc033_signup_response_never_exposes_the_password_in_plain_text(
    client: TestClient,
) -> None:
    pw = strong_password()

    response = client.post("/auth/signup", json={"email": "ivan.new@example.com", "password": pw})

    assert response.status_code == 200
    body_text = response.text
    assert pw not in body_text
    body = response.json()
    assert "password" not in body["user"]


def test_tc034_correct_password_authenticates_after_signup(client: TestClient) -> None:
    pw = strong_password()
    signup = client.post("/auth/signup", json={"email": "julia.new@example.com", "password": pw})
    assert signup.status_code == 200

    response = client.post("/auth/login", json={"email": "julia.new@example.com", "password": pw})

    assert response.status_code == 200
    assert response.json()["token"]


def test_tc035_login_fails_with_a_wrong_password(client: TestClient) -> None:
    signup_pw = strong_password()
    signup = client.post(
        "/auth/signup", json={"email": "karen.new@example.com", "password": signup_pw}
    )
    assert signup.status_code == 200
    wrong_pw = strong_password()

    response = client.post(
        "/auth/login", json={"email": "karen.new@example.com", "password": wrong_pw}
    )

    assert response.status_code == 401


def test_tc001_successful_login_returns_token_and_user(client: TestClient) -> None:
    pw = strong_password()
    signup = client.post("/auth/signup", json={"email": "alice@example.com", "password": pw})
    assert signup.status_code == 200
    created = signup.json()["user"]

    response = client.post("/auth/login", json={"email": "alice@example.com", "password": pw})

    assert response.status_code == 200
    body = response.json()
    assert body["token"]
    assert body["user"]["id"] == created["id"]
    assert body["user"]["email"] == created["email"]
    assert body["user"]["role"] == created["role"]
    assert body["user"]["plan"] == created["plan"]


def test_tc003_wrong_password_rejected_with_generic_message(client: TestClient) -> None:
    pw = strong_password()
    signup = client.post("/auth/signup", json={"email": "carol@example.com", "password": pw})
    assert signup.status_code == 200
    wrong_pw = strong_password()

    response = client.post("/auth/login", json={"email": "carol@example.com", "password": wrong_pw})

    assert response.status_code == 401
    detail = response.json()["detail"]
    assert detail
    assert "carol@example.com" not in detail
    assert "carol" not in detail.lower()


def test_tc004_login_with_unregistered_email_gives_same_generic_message(
    client: TestClient,
) -> None:
    pw = strong_password()
    signup = client.post("/auth/signup", json={"email": "diana.new@example.com", "password": pw})
    assert signup.status_code == 200
    wrong_pw = strong_password()

    wrong_password_response = client.post(
        "/auth/login", json={"email": "diana.new@example.com", "password": wrong_pw}
    )
    unregistered_response = client.post(
        "/auth/login", json={"email": "unknown-user-07@example.com", "password": wrong_pw}
    )

    assert wrong_password_response.status_code == 401
    assert unregistered_response.status_code == wrong_password_response.status_code
    assert unregistered_response.json()["detail"] == wrong_password_response.json()["detail"]


def test_tc006_deactivated_account_login_rejected_with_distinct_message(
    client: TestClient, db_session: Session
) -> None:
    pw = strong_password()
    ensure_user(db_session, email="erin@example.com", password=pw, role=USER_ROLE)
    user = db_session.query(User).filter(User.email == "erin@example.com").one()
    user.is_active = False
    db_session.flush()

    response = client.post("/auth/login", json={"email": "erin@example.com", "password": pw})

    assert response.status_code == 403
    detail = response.json()["detail"]
    assert detail
    assert detail.lower() != "invalid email or password"
