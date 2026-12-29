"""US-003: Log out and session expiry.

AC-007: logging out ends the session so its token no longer grants access.
AC-008: a session left inactive beyond the configured lifetime is treated as expired.
"""

from datetime import datetime, timedelta
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from tests.helpers import strong_password


def _email() -> str:
    return f"logout-{uuid4().hex[:8]}@example.com"


def test_tc018_logout_revokes_the_session_token(client: TestClient) -> None:
    pw = strong_password()
    signup = client.post("/auth/signup", json={"email": "logout.user1@example.com", "password": pw})
    assert signup.status_code == 200
    tok = signup.json()["token"]
    client.headers["Authorization"] = f"Bearer {tok}"

    first_logout = client.post("/auth/logout")

    assert first_logout.status_code == 200
    assert first_logout.json()["ok"] is True

    second_logout = client.post("/auth/logout")

    assert second_logout.status_code == 401


def test_tc020_authenticated_action_rejected_with_no_active_session(client: TestClient) -> None:
    response = client.post("/auth/logout")

    assert response.status_code == 401


class _ForwardDatetime(datetime):
    """`datetime`, but `now`/`utcnow` answer as if the configured inactivity window had
    already elapsed: there is no way to make the real clock run 31 minutes forward from a
    test, so the app's own notion of "now" is moved forward instead."""

    _advance = timedelta(minutes=31)

    @classmethod
    def now(cls, tz=None):  # type: ignore[override]
        return datetime.now(tz) + cls._advance

    @classmethod
    def utcnow(cls):  # type: ignore[override]
        return datetime.utcnow() + cls._advance


def test_tc023_session_expires_after_the_configured_inactivity_period(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    pw = strong_password()
    signup = client.post("/auth/signup", json={"email": _email(), "password": pw})
    assert signup.status_code == 200
    email = signup.json()["user"]["email"]

    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200
    tok = login.json()["token"]
    client.headers["Authorization"] = f"Bearer {tok}"

    monkeypatch.setattr("app.auth.datetime", _ForwardDatetime)
    expired = client.post("/auth/logout")

    assert expired.status_code == 401
