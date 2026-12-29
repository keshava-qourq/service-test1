"""Add the users.plan column and a uniqueness constraint on email.

US-001: every account carries the plan it signed up on (Free), and the email
address an account is created for must be unique so a duplicate signup is
rejected by the database itself, not only by a pre-check in the service.

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("plan", sa.String(50), nullable=False, server_default="Free"),
    )
    op.create_unique_constraint("uq_users_email", "users", ["email"])


def downgrade() -> None:
    op.drop_constraint("uq_users_email", "users", type_="unique")
    op.drop_column("users", "plan")
