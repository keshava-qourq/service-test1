import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./Dashboard";
import { api } from "@/api/client";
import { apiError, apiOk } from "@/api/test-responses";

vi.mock("@/api/client", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

function renderScreen() {
  return render(
    <MemoryRouter>
      <Screen />
    </MemoryRouter>,
  );
}

async function openForm() {
  await userEvent.click(screen.getByRole("button", { name: "Raise a ticket" }));
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Raise a ticket", () => {
  it("[AC-015] submits a non-empty subject and description and shows the created ticket", async () => {
    vi.mocked(api.POST).mockResolvedValue(
      apiOk(
        {
          id: "TCK-3001",
          subject: "Printer offline",
          description: "The third-floor printer stopped responding this morning.",
          status: "Open",
          requester_id: "u_1",
          created_at: "2026-12-29T10:06:00Z",
        },
        201,
      ),
    );

    renderScreen();
    await openForm();

    await userEvent.type(screen.getByLabelText("Subject *"), "Printer offline");
    await userEvent.type(
      screen.getByLabelText("Description *"),
      "The third-floor printer stopped responding this morning.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send to the queue" }));

    expect(await screen.findByText(/TCK-3001 is open/)).toBeInTheDocument();
    expect(vi.mocked(api.POST)).toHaveBeenCalledWith(
      "/tickets",
      expect.objectContaining({
        body: {
          subject: "Printer offline",
          description: "The third-floor printer stopped responding this morning.",
        },
      }),
    );
  });

  it("[AC-016] shows a validation message and does not submit when the subject is empty", async () => {
    renderScreen();
    await openForm();

    await userEvent.type(
      screen.getByLabelText("Description *"),
      "The third-floor printer stopped responding this morning.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send to the queue" }));

    expect(await screen.findByText("Enter subject.")).toBeInTheDocument();
    expect(vi.mocked(api.POST)).not.toHaveBeenCalled();
  });

  it("[AC-016] shows a validation message and does not submit when the description is empty", async () => {
    renderScreen();
    await openForm();

    await userEvent.type(screen.getByLabelText("Subject *"), "Printer offline");
    await userEvent.click(screen.getByRole("button", { name: "Send to the queue" }));

    expect(await screen.findByText("Enter description.")).toBeInTheDocument();
    expect(vi.mocked(api.POST)).not.toHaveBeenCalled();
  });

  it("[AC-015] shows the server's error and keeps the form open when the ticket is not created", async () => {
    vi.mocked(api.POST).mockResolvedValue(apiError({}, 500));

    renderScreen();
    await openForm();

    await userEvent.type(screen.getByLabelText("Subject *"), "Printer offline");
    await userEvent.type(
      screen.getByLabelText("Description *"),
      "The third-floor printer stopped responding this morning.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send to the queue" }));

    expect(
      await screen.findByText("Something went wrong creating your ticket. Try again."),
    ).toBeInTheDocument();
  });
});
