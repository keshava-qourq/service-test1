"""Retired: superseded by 0007_tickets_updated_at.py.

This file's revision id ("0006") collided with 0006_ticket_thread.py once both
stories' migrations landed on the sprint branch. The real change now lives in
0007_tickets_updated_at.py, which chains after 0006_ticket_thread. This file is kept
only so its old revision id does not vanish from history; it does nothing.

Revision ID: 0006b
Revises: 0007
"""

revision: str = "0006b"
down_revision: str | None = "0007"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
