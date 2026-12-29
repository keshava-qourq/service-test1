"""Admin user management: listing users, changing role, deactivating (US-005).

Covers AC-012 (list shows email, role, active status), AC-013 (role change takes
effect on the user's next request) and AC-014 (deactivation revokes login and
existing sessions).
"""

from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, AGENT_ROLE, USER_ROLE, ensure_user
from app.main import app
from app.models import User
from tests.helpers import strong_password


def _email(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:8]}@example.com"


def _login_as(db_session: Session, role: str, email: str | None = None) -> tuple[TestClient, dict]:
    """A fresh signed-in client for a user of the given role, made for this test only."""
    email = email or _email(role)
    pw = strong_password()
    ensure_user(db_session, email=email, password=pw, role=role)
    tc = TestClient(app)
    response = tc.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    body = response.json()
    tc.headers["Authorization"] = f"Bearer {body['token']}"
    return tc, body["user"]


def test_tc021_deactivating_user_revokes_existing_session(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    pw = strong_password()
    signup = client.post("/auth/signup", json={"email": _email("dana-deact"), "password": pw})
    assert signup.status_code == 200
    dana = signup.json()["user"]
    dana_token = signup.json()["token"]
    dana_client = TestClient(app)
    dana_client.headers["Authorization"] = f"Bearer {dana_token}"

    patch = admin_client.patch(f"/users/{dana['id']}", json={"isActive": False})
    assert patch.status_code == 200
    assert patch.json()["isActive"] is False

    # The API spec has no POST /auth/logout, and /auth/me declares no error response.
    # GET /users declares 401 ("Sign in first."), so it is used here to prove the
    # deactivated user's existing session no longer grants access.
    listing = dana_client.get("/users", params={"page": 1, "page_size": 10})
    assert listing.status_code == 401


def test_tc008_end_user_denied_admin_only_user_list(auth_client: TestClient) -> None:
    response = auth_client.get("/users", params={"page": 1, "page_size": 10})

    assert response.status_code == 403


def test_tc012_agent_denied_changing_user_role(
    db_session: Session, admin_client: TestClient
) -> None:
    agent_client, _ = _login_as(db_session, AGENT_ROLE)
    bob_email = _email("bob-enduser")
    bob_client, bob = _login_as(db_session, USER_ROLE, email=bob_email)

    response = agent_client.patch(f"/users/{bob['id']}", json={"role": "agent"})

    assert response.status_code == 403

    listing = admin_client.get("/users", params={"page": 1, "page_size": 50})
    assert listing.status_code == 200
    bob_row = next(item for item in listing.json()["items"] if item["email"] == bob_email)
    assert bob_row["role"] == USER_ROLE


def test_tc016_unauthenticated_request_for_users_is_denied(client: TestClient) -> None:
    response = client.get("/users", params={"page": 1, "page_size": 10})

    assert response.status_code == 401


def test_tc037_admin_lists_users_with_email_role_and_active_status(
    admin_client: TestClient, db_session: Session
) -> None:
    sofia_email = _email("sofia")
    ensure_user(db_session, email=sofia_email, password=strong_password(), role=USER_ROLE)
    marco_email = _email("marco")
    ensure_user(db_session, email=marco_email, password=strong_password(), role=AGENT_ROLE)

    marco = db_session.query(User).filter(User.email == marco_email).one()
    marco.is_active = False
    db_session.flush()

    response = admin_client.get("/users", params={"page": 1, "page_size": 50})

    assert response.status_code == 200
    items = response.json()["items"]
    sofia_row = next(item for item in items if item["email"] == sofia_email)
    assert sofia_row["role"] == USER_ROLE
    assert sofia_row["isActive"] is True
    marco_row = next(item for item in items if item["email"] == marco_email)
    assert marco_row["role"] == AGENT_ROLE
    assert marco_row["isActive"] is False


def test_tc038_non_admin_cannot_list_users(auth_client: TestClient) -> None:
    response = auth_client.get("/users", params={"page": 1, "page_size": 10})

    assert response.status_code == 403


def test_tc040_role_change_takes_effect_on_next_request(
    auth_client: TestClient, admin_client: TestClient
) -> None:
    me = auth_client.get("/auth/me")
    assert me.status_code == 200
    sofia_id = me.json()["id"]

    patch = admin_client.patch(f"/users/{sofia_id}", json={"role": "admin"})
    assert patch.status_code == 200
    assert patch.json()["role"] == ADMIN_ROLE

    response = auth_client.get("/users", params={"page": 1, "page_size": 10})

    assert response.status_code == 200


def test_tc041_role_change_rejects_an_invalid_role_value(
    db_session: Session, admin_client: TestClient
) -> None:
    noah_email = _email("noah")
    ensure_user(db_session, email=noah_email, password=strong_password(), role=AGENT_ROLE)

    noah = db_session.query(User).filter(User.email == noah_email).one()

    response = admin_client.patch(f"/users/{noah.id}", json={"role": "superuser"})

    assert response.status_code == 422

    listing = admin_client.get("/users", params={"page": 1, "page_size": 50})
    noah_row = next(item for item in listing.json()["items"] if item["email"] == noah_email)
    assert noah_row["role"] == AGENT_ROLE


def test_tc042_role_change_on_a_nonexistent_user_is_rejected(
    admin_client: TestClient,
) -> None:
    response = admin_client.patch("/users/nonexistent-999", json={"role": "agent"})

    assert response.status_code == 404


def test_tc044_non_admin_cannot_change_another_users_role(
    db_session: Session, auth_client: TestClient, admin_client: TestClient
) -> None:
    marco_email = _email("marco")
    ensure_user(db_session, email=marco_email, password=strong_password(), role=AGENT_ROLE)

    marco = db_session.query(User).filter(User.email == marco_email).one()
    marco.is_active = False
    db_session.flush()

    response = auth_client.patch(f"/users/{marco.id}", json={"role": "admin"})

    assert response.status_code == 403

    listing = admin_client.get("/users", params={"page": 1, "page_size": 50})
    marco_row = next(item for item in listing.json()["items"] if item["email"] == marco_email)
    assert marco_row["role"] == AGENT_ROLE


def test_tc045_deactivating_user_revokes_login_and_existing_sessions(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    elena_email = _email("elena")
    elena_pw = strong_password()
    ensure_user(db_session, email=elena_email, password=elena_pw, role=ADMIN_ROLE)
    elena_client = TestClient(app)
    login = elena_client.post("/auth/login", json={"email": elena_email, "password": elena_pw})
    assert login.status_code == 200
    elena_id = login.json()["user"]["id"]
    elena_client.headers["Authorization"] = f"Bearer {login.json()['token']}"

    patch = admin_client.patch(f"/users/{elena_id}", json={"isActive": False})
    assert patch.status_code == 200
    assert patch.json()["isActive"] is False

    listing = elena_client.get("/users", params={"page": 1, "page_size": 10})
    assert listing.status_code == 401

    # The spec declares 403 ("This account is not active.") for /auth/login, not 400,
    # as the distinct response for a deactivated account.
    second_login = client.post("/auth/login", json={"email": elena_email, "password": elena_pw})
    assert second_login.status_code == 403


def test_tc046_deactivating_a_nonexistent_user_is_rejected(
    admin_client: TestClient,
) -> None:
    response = admin_client.patch("/users/nonexistent-888", json={"isActive": False})

    assert response.status_code == 404


def test_tc048_non_admin_cannot_deactivate_another_user(
    db_session: Session, auth_client: TestClient, admin_client: TestClient
) -> None:
    noah_email = _email("noah")
    ensure_user(db_session, email=noah_email, password=strong_password(), role=AGENT_ROLE)

    noah = db_session.query(User).filter(User.email == noah_email).one()

    response = auth_client.patch(f"/users/{noah.id}", json={"isActive": False})

    assert response.status_code == 403

    listing = admin_client.get("/users", params={"page": 1, "page_size": 50})
    noah_row = next(item for item in listing.json()["items"] if item["email"] == noah_email)
    assert noah_row["isActive"] is True
