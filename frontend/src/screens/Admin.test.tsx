import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./Admin";
import { api } from "@/api/client";
import { apiError, apiOk } from "@/api/test-responses";

vi.mock("@/api/client", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn() } }));

function renderScreen() {
  return render(
    <MemoryRouter>
      <Screen />
    </MemoryRouter>,
  );
}

const USERS = [
  { id: "u_1", email: "amara.okafor@kestrelfreight.co.uk", role: "admin", isActive: true },
  { id: "u_2", email: "nadia.rahman@kestrelfreight.co.uk", role: "end-user", isActive: false },
];

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Admin user management", () => {
  it("[AC-012] shows each user's email, role and active status", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk({ items: USERS, total: 2 }));

    renderScreen();

    expect(await screen.findByText("amara.okafor@kestrelfreight.co.uk")).toBeInTheDocument();
    expect(screen.getByText("nadia.rahman@kestrelfreight.co.uk")).toBeInTheDocument();
    expect(screen.getByLabelText("Role for amara.okafor@kestrelfreight.co.uk")).toHaveValue(
      "admin",
    );
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Deactivated")).toBeInTheDocument();
  });

  it("[AC-012] shows an error state when the list does not load", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiError({ detail: "nope" }, 500));

    renderScreen();

    expect(await screen.findByText("The list did not load")).toBeInTheDocument();
  });

  it("[AC-013] changing a user's role saves it and shows the server's confirmation", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk({ items: USERS, total: 2 }));
    vi.mocked(api.PATCH).mockResolvedValue(
      apiOk({
        id: "u_2",
        email: "nadia.rahman@kestrelfreight.co.uk",
        role: "agent",
        isActive: false,
      }),
    );

    renderScreen();
    await screen.findByText("nadia.rahman@kestrelfreight.co.uk");

    await userEvent.selectOptions(
      screen.getByLabelText("Role for nadia.rahman@kestrelfreight.co.uk"),
      "agent",
    );
    const dialog = screen.getByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Change role" }));

    expect(
      await screen.findByText(
        "nadia.rahman@kestrelfreight.co.uk is now agent. The new permissions apply on their next request.",
      ),
    ).toBeInTheDocument();
    expect(vi.mocked(api.PATCH)).toHaveBeenCalledWith(
      "/users/{user_id}",
      expect.objectContaining({
        params: { path: { user_id: "u_2" } },
        body: { role: "agent" },
      }),
    );
  });

  it("[AC-014] deactivating a user revokes access and shows the server's confirmation", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk({ items: USERS, total: 2 }));
    vi.mocked(api.PATCH).mockResolvedValue(
      apiOk({
        id: "u_1",
        email: "amara.okafor@kestrelfreight.co.uk",
        role: "admin",
        isActive: false,
      }),
    );

    renderScreen();
    await screen.findByText("amara.okafor@kestrelfreight.co.uk");

    await userEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    const dialog = screen.getByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Deactivate account" }));

    expect(
      await screen.findByText(
        "amara.okafor@kestrelfreight.co.uk is deactivated. Their sessions no longer grant access and they cannot log in.",
      ),
    ).toBeInTheDocument();
    expect(vi.mocked(api.PATCH)).toHaveBeenCalledWith(
      "/users/{user_id}",
      expect.objectContaining({
        params: { path: { user_id: "u_1" } },
        body: { isActive: false },
      }),
    );
  });

  it("[AC-014] shows an error message when deactivation is refused", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk({ items: USERS, total: 2 }));
    vi.mocked(api.PATCH).mockResolvedValue(apiError({}, 403));

    renderScreen();
    await screen.findByText("amara.okafor@kestrelfreight.co.uk");

    await userEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    const dialog = screen.getByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Deactivate account" }));

    expect(
      await screen.findByText("Could not deactivate that account. Try again."),
    ).toBeInTheDocument();
  });
});
