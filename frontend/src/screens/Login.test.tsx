import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./Login";
import { api } from "@/api/client";
import { apiError, apiOk } from "@/api/test-responses";
import { getSessionToken } from "@/lib/api";

vi.mock("@/api/client", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

function renderScreen() {
  return render(
    <MemoryRouter>
      <Screen />
    </MemoryRouter>,
  );
}

async function fillAndSubmitSignup(email: string, password: string) {
  await userEvent.click(screen.getByRole("button", { name: "Create one to raise tickets" }));
  await userEvent.type(screen.getByLabelText("01 / Email"), email);
  await userEvent.type(screen.getByLabelText("02 / Password"), password);
  await userEvent.click(screen.getByRole("button", { name: "Create account" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe("Login signup", () => {
  it("[AC-001] creates the account, signs the user in and shows the Free end-user account", async () => {
    vi.mocked(api.POST).mockResolvedValue(
      apiOk({
        token: "a-session-token",
        user: { id: "u_1", email: "new.user@northgate.co", role: "end-user", plan: "Free" },
      }),
    );

    renderScreen();
    await fillAndSubmitSignup("new.user@northgate.co", "a-strong-password");

    expect(await screen.findByText("Account created. You are signed in.")).toBeInTheDocument();
    expect(screen.getByText("new.user@northgate.co")).toBeInTheDocument();
    expect(screen.getByText("end-user")).toBeInTheDocument();
    expect(screen.getByText("Free")).toBeInTheDocument();
    await waitFor(() => expect(getSessionToken()).toBe("a-session-token"));
    expect(vi.mocked(api.POST)).toHaveBeenCalledWith(
      "/auth/signup",
      expect.objectContaining({
        body: { email: "new.user@northgate.co", password: "a-strong-password" },
      }),
    );
  });

  it("[AC-002] shows the already-registered message and does not sign the user in", async () => {
    vi.mocked(api.POST).mockResolvedValue(apiError({}, 409));

    renderScreen();
    await fillAndSubmitSignup("taken@northgate.co", "a-strong-password");

    expect(
      await screen.findByText(
        "That email is already registered. Sign in instead, or use another address.",
      ),
    ).toBeInTheDocument();
    expect(getSessionToken()).toBeNull();
  });
});
