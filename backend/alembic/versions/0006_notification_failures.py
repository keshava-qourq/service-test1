"""Add the notification_failures table.

US-011.2: AC-028/NFR-009 — saving an agent's reply triggers a SendGrid notification to
the ticket's end-user; when SendGrid is unavailable or errors, the reply stays saved
and this table records the failure for follow-up instead of losing it.

Revision ID: 0008
Revises: 0006a
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0008"
down_revision: str | None = "0006a"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "notification_failures",
        sa.Column("id", sa.String(36), primary_key=True, nullable=False),
        sa.Column("ticket_id", sa.String(36), sa.ForeignKey("tickets.id"), nullable=False),
        sa.Column(
            "ticket_message_id",
            sa.String(36),
            sa.ForeignKey("ticket_messages.id"),
            nullable=False,
        ),
        sa.Column("recipient_email", sa.String(255), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_notification_failures_ticket_id", "notification_failures", ["ticket_id"])


def downgrade() -> None:
    op.drop_index("ix_notification_failures_ticket_id", table_name="notification_failures")
    op.drop_table("notification_failures")
