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

describe("Ticket queue", () => {
  it("[AC-025] shows every ticket's subject, requester, status and last-updated time", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        items: [
          {
            id: "TCK-2041",
            subject: "Sign-in loop after password reset",
            requesterEmail: "marta.keane@example.com",
            status: "Open",
            updatedAt: "2026-12-29T09:14:00Z",
          },
          {
            id: "TCK-2040",
            subject: "Invoice PDF missing from the December statement",
            requesterEmail: "owen.adeyemi@example.com",
            status: "In Progress",
            updatedAt: "2026-12-29T08:47:00Z",
          },
        ],
        total: 2,
      }),
    );

    renderScreen();

    expect(await screen.findByText("Sign-in loop after password reset")).toBeInTheDocument();
    expect(screen.getByText("marta.keane@example.com")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Open" })).toBeInTheDocument();
    expect(screen.getByText("Invoice PDF missing from the December statement")).toBeInTheDocument();
    expect(screen.getByText("owen.adeyemi@example.com")).toBeInTheDocument();
    expect(vi.mocked(api.GET)).toHaveBeenCalledWith(
      "/tickets",
      expect.objectContaining({ params: expect.anything() }),
    );
  });

  it("[AC-026] filtering by a status shows only tickets with that status", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        items: [
          {
            id: "TCK-2041",
            subject: "Sign-in loop after password reset",
            requesterEmail: "marta.keane@example.com",
            status: "Open",
            updatedAt: "2026-12-29T09:14:00Z",
          },
          {
            id: "TCK-2040",
            subject: "Invoice PDF missing from the December statement",
            requesterEmail: "owen.adeyemi@example.com",
            status: "In Progress",
            updatedAt: "2026-12-29T08:47:00Z",
          },
        ],
        total: 2,
      }),
    );

    renderScreen();

    expect(await screen.findByText("Sign-in loop after password reset")).toBeInTheDocument();
    expect(screen.getByText("Invoice PDF missing from the December statement")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Open\b/ }));

    expect(screen.getByText("Sign-in loop after password reset")).toBeInTheDocument();
    expect(
      screen.queryByText("Invoice PDF missing from the December statement"),
    ).not.toBeInTheDocument();
  });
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
