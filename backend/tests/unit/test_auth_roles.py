"""Unit tests for role-based access enforcement (app/auth.require_roles).

AC-009: an end-user is refused on an agent/admin-only action.
AC-010: a support agent is refused on an admin-only action.
AC-011: an unauthenticated caller is refused, not shown any data.
"""

import pytest
from fastapi import HTTPException

from app.auth import ADMIN_ROLE, AGENT_ROLE, USER_ROLE, current_user, require_roles
from app.models import User


def _user(role: str) -> User:
    return User(
        id="11111111-1111-1111-1111-111111111111",
        email="someone@example.com",
        password_hash="x",
        role=role,
        plan="Free",
        is_active=True,
    )


def test_ac011_an_unauthenticated_request_is_refused_with_401() -> None:
    with pytest.raises(HTTPException) as excinfo:
        current_user(None, session=None)  # type: ignore[arg-type]

    assert excinfo.value.status_code == 401


def test_ac009_an_end_user_is_refused_an_agent_only_action() -> None:
    check = require_roles(AGENT_ROLE, ADMIN_ROLE)

    with pytest.raises(HTTPException) as excinfo:
        check(_user(USER_ROLE))

    assert excinfo.value.status_code == 403


def test_ac009_an_end_user_is_refused_an_admin_only_action() -> None:
    check = require_roles(ADMIN_ROLE)

    with pytest.raises(HTTPException) as excinfo:
        check(_user(USER_ROLE))

    assert excinfo.value.status_code == 403


def test_ac010_a_support_agent_is_refused_an_admin_only_action() -> None:
    check = require_roles(ADMIN_ROLE)

    with pytest.raises(HTTPException) as excinfo:
        check(_user(AGENT_ROLE))

    assert excinfo.value.status_code == 403


def test_an_admin_is_admitted_to_an_admin_only_action() -> None:
    check = require_roles(ADMIN_ROLE)

    assert check(_user(ADMIN_ROLE)).role == ADMIN_ROLE


def test_an_agent_is_admitted_to_an_agent_or_admin_action() -> None:
    check = require_roles(AGENT_ROLE, ADMIN_ROLE)

    assert check(_user(AGENT_ROLE)).role == AGENT_ROLE
