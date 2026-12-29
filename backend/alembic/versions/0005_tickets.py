"""Add the tickets table.

US-006: an end-user raises a ticket with a subject and description; it is created as
Open, linked to its requester, with a creation timestamp (AC-015).

Revision ID: 0005
Revises: 0004
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "tickets",
        sa.Column("id", sa.String(36), primary_key=True, nullable=False),
        sa.Column("subject", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("status", sa.String(50), nullable=False, server_default="Open"),
        sa.Column("requester_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_tickets_requester_id", "tickets", ["requester_id"])


def downgrade() -> None:
    op.drop_index("ix_tickets_requester_id", table_name="tickets")
    op.drop_table("tickets")
