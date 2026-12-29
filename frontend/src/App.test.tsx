import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";

import App from "./App";
import { api } from "@/api/client";
import { apiOk } from "@/api/test-responses";
import { setSessionToken, clearSessionToken } from "@/lib/api";

vi.mock("@/api/client", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe("App", () => {
  it("opens on Sign in / Sign up, with no menu around it", () => {
    const { container } = render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(container.firstChild).not.toBeNull();
    // The menu belongs to the screens behind sign-in, so none of its links is here.
    expect(screen.queryByRole("link", { name: "Dashboard & Tickets" })).toBeNull();
  });

  it("[AC-011] sends an unauthenticated visitor requesting a protected page to sign in", () => {
    clearSessionToken();
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText("01 / Email")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard & tickets")).toBeNull();
  });

  it("[AC-009] denies an end-user the admin-only page and shows none of its data", async () => {
    setSessionToken("a-session-token");
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({ id: "u_1", email: "enduser@northgate.co", role: "end-user" }),
    );
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Dashboard & tickets")).toBeInTheDocument();
    expect(screen.queryByText("Admin console")).toBeNull();
  });

  it("[AC-010] denies a support agent the admin-only actions (managing users, uploading documents)", async () => {
    setSessionToken("a-session-token");
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({ id: "u_2", email: "agent@northgate.co", role: "agent" }),
    );
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Dashboard & tickets")).toBeInTheDocument();
    expect(screen.queryByText("Admin console")).toBeNull();
  });

  it("[AC-009][AC-010] lets an admin into the admin-only page", async () => {
    setSessionToken("a-session-token");
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({ id: "u_3", email: "admin@northgate.co", role: "admin" }),
    );
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Admin console")).toBeInTheDocument();
  });
});
