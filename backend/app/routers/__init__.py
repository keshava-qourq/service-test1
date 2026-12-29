"""Generated routers: one per architecture component that owns endpoints."""

from app.auth import ADMIN_ROLE, AGENT_ROLE, USER_ROLE, require_roles

# Shared role dependencies (US-004): a router adds one of these to a route's
# `Depends(...)` to restrict it, on top of the `current_user`/`require_roles` it already
# gets from app.auth for 401. `require_any_role` admits every signed-in user, so it only
# enforces AC-011 (authentication); the other two also enforce AC-009/AC-010 (role).
require_any_role = require_roles(USER_ROLE, AGENT_ROLE, ADMIN_ROLE)
require_agent_or_admin = require_roles(AGENT_ROLE, ADMIN_ROLE)
require_admin = require_roles(ADMIN_ROLE)

__all__ = ["require_any_role", "require_agent_or_admin", "require_admin"]
