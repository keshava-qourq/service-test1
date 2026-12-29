"""Admin user management: list users and change a user's role or active status.

Every route here is admin-only (AC-012, AC-013, AC-014): `require_roles(ADMIN_ROLE)`
turns an unauthenticated request into 401 and a signed-in non-admin into 403.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, require_roles
from app.database import get_db
from app.errors import NOT_AUTHENTICATED, NOT_PERMITTED, USER_NOT_FOUND
from app.models import User
from app.schemas import UserListResponse, UserSummary, UserUpdateRequest

router = APIRouter(
    prefix="/users",
    tags=["Users"],
    dependencies=[Depends(require_roles(ADMIN_ROLE))],
)


def _to_summary(user: User) -> UserSummary:
    return UserSummary(id=str(user.id), email=user.email, role=user.role, is_active=user.is_active)


@router.get(
    "",
    responses={
        **NOT_AUTHENTICATED.response(),
        **NOT_PERMITTED.response(),
    },
)
def list_users(
    session: Annotated[Session, Depends(get_db)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 10,
) -> UserListResponse:
    total = session.scalar(select(func.count()).select_from(User)) or 0
    users = session.scalars(
        select(User).order_by(User.email).offset((page - 1) * page_size).limit(page_size)
    ).all()
    return UserListResponse(items=[_to_summary(user) for user in users], total=total)


@router.patch(
    "/{user_id}",
    responses={
        **NOT_AUTHENTICATED.response(),
        **NOT_PERMITTED.response(),
        **USER_NOT_FOUND.response(),
    },
)
def update_user(
    user_id: Annotated[str, Path()],
    body: UserUpdateRequest,
    session: Annotated[Session, Depends(get_db)],
) -> UserSummary:
    user = session.get(User, user_id)
    if user is None:
        raise USER_NOT_FOUND.as_exception()
    if body.role is not None:
        user.role = body.role
    if body.is_active is not None:
        user.is_active = body.is_active
    session.flush()
    session.commit()
    return _to_summary(user)
