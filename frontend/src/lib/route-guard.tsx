// Route-level guards (US-004.3): an unauthenticated visitor to a protected page is sent
// to sign in (AC-011); a signed-in user whose role is not allowed a page never sees it
// render (AC-009, AC-010). Both guards are layout routes: they render `<Outlet />` when
// the visitor may proceed, and a redirect otherwise, so the protected screen's code never
// runs for a visitor who should not see it.
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

import { api } from "@/api/client";
import { getSessionToken } from "@/lib/api";

/** No session token at all: not authenticated, so never request the page (AC-011). */
export function RequireAuth() {
  if (!getSessionToken()) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

type RoleStatus = "checking" | "allowed" | "denied" | "unauthenticated";

/**
 * Signed in, but only for the roles listed. Looks the account's role up from the server
 * (never trusts anything kept on the page) before letting the route's content render, so
 * an end-user or support agent who reaches an admin-only route never sees its data
 * (AC-009, AC-010).
 */
export function RequireRole({ roles }: { roles: string[] }) {
  const [status, setStatus] = React.useState<RoleStatus>("checking");

  React.useEffect(() => {
    let active = true;
    if (!getSessionToken()) {
      setStatus("unauthenticated");
      return;
    }
    api.GET("/auth/me").then(({ data, error }) => {
      if (!active) return;
      if (error || !data) {
        setStatus("unauthenticated");
        return;
      }
      setStatus(roles.includes(data.role) ? "allowed" : "denied");
    });
    return () => {
      active = false;
    };
  }, [roles]);

  if (status === "checking") return null;
  if (status === "unauthenticated") return <Navigate to="/login" replace />;
  if (status === "denied") return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
