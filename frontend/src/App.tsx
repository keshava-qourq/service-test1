import { NavLink, Navigate, Outlet, Route, Routes } from "react-router-dom";

import Login from "@/screens/Login";
import Dashboard from "@/screens/Dashboard";
import TicketDetail from "@/screens/TicketDetail";
import Admin from "@/screens/Admin";
import Assistant from "@/screens/Assistant";
import Docs from "@/screens/Docs";
import { RequireAuth, RequireRole } from "@/lib/route-guard";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "block rounded-[var(--brand-radius)] px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-[var(--brand-hover)] text-[var(--brand-fg)]" : "text-[var(--brand-fg-muted)]",
  ].join(" ");

// The screens behind sign-in render inside the side menu. Login and the other
// screens shown before sign-in render on their own, with no menu around them.
function Shell() {
  return (
    <div className="flex min-h-screen">
      <aside
        className="w-56 shrink-0 border-r p-4"
        style={{
          backgroundColor: "var(--brand-surface)",
          borderColor: "var(--brand-border)",
        }}
      >
        <p
          className="mb-4 px-3 text-sm font-semibold"
          style={{ fontFamily: "var(--brand-font-heading)" }}
        >
          {"Service-test1"}
        </p>
        <nav className="flex flex-col gap-1">
          <NavLink to="/dashboard" className={navLinkClass}>
            {"Dashboard & Tickets"}
          </NavLink>
          <NavLink to="/ticket-detail" className={navLinkClass}>
            {"Ticket Detail"}
          </NavLink>
          <NavLink to="/admin" className={navLinkClass}>
            {"Admin Console"}
          </NavLink>
          <NavLink to="/assistant" className={navLinkClass}>
            {"AI Assistant"}
          </NavLink>
          <NavLink to="/docs" className={navLinkClass}>
            {"Documentation"}
          </NavLink>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth />}>
        <Route element={<Shell />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/ticket-detail" element={<TicketDetail />} />
          <Route element={<RequireRole roles={["admin"]} />}>
            <Route path="/admin" element={<Admin />} />
          </Route>
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/docs" element={<Docs />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
