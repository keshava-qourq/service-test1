"""Add tickets.updated_at.

US-010: the ticket queue reports each ticket's last-updated time (AC-025).

Revision ID: 0007
Revises: 0006
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column(
        "tickets",
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.execute("UPDATE tickets SET updated_at = created_at WHERE updated_at IS NULL")
    op.alter_column("tickets", "updated_at", nullable=False)


def downgrade() -> None:
    op.drop_column("tickets", "updated_at")
