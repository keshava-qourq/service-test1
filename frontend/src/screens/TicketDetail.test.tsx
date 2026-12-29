import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./TicketDetail";
import { api } from "@/api/client";
import { apiError, apiOk } from "@/api/test-responses";

vi.mock("@/api/client", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn() } }));

function renderScreen(ticketId = "TCK-2048") {
  return render(
    <MemoryRouter initialEntries={[`/ticket-detail?id=${ticketId}`]}>
      <Screen />
    </MemoryRouter>,
  );
}

const TICKET = {
  id: "TCK-2048",
  subject: "CSV export fails on invoices over 500 rows",
  description: "Every invoice export above roughly 500 rows returns an empty file.",
  status: "Open",
  requester_id: "u_1",
  created_at: "2026-12-22T09:14:00Z",
  attachments: [],
  messages: [],
};

function mockGetByPath({ me, ticket }) {
  vi.mocked(api.GET).mockImplementation((path) => {
    if (path === "/auth/me") return Promise.resolve(me);
    return Promise.resolve(ticket);
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Ticket Detail", () => {
  it("[AC-023] shows subject, description, status, attachments and the ordered thread", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        id: "TCK-2048",
        subject: "CSV export fails on invoices over 500 rows",
        description: "Every invoice export above roughly 500 rows returns an empty file.",
        status: "In Progress",
        requester_id: "u_1",
        created_at: "2026-12-22T09:14:00Z",
        attachments: [{ id: "att-301", filename: "csv-export-error.png" }],
        messages: [
          {
            id: "m-1",
            author_id: "u_agent",
            body: "Thanks for the detail, reproduced it on staging.",
            created_at: "2026-12-22T11:02:00Z",
          },
          {
            id: "m-2",
            author_id: "u_1",
            body: "Here is the screen we get once the spinner stops.",
            created_at: "2026-12-22T13:40:00Z",
          },
        ],
      }),
    );

    renderScreen();

    expect(
      await screen.findByText("CSV export fails on invoices over 500 rows"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Every invoice export above roughly 500 rows returns an empty file."),
    ).toBeInTheDocument();
    expect(screen.getByText("Status: In Progress")).toBeInTheDocument();
    expect(screen.getByText("csv-export-error.png")).toBeInTheDocument();

    const messages = screen.getAllByText(/Thanks for the detail|Here is the screen/);
    expect(messages[0]).toHaveTextContent("Thanks for the detail, reproduced it on staging.");
    expect(messages[1]).toHaveTextContent("Here is the screen we get once the spinner stops.");
    expect(screen.getByText("u_agent")).toBeInTheDocument();
    expect(screen.getByText("2026-12-22T11:02:00Z")).toBeInTheDocument();

    expect(vi.mocked(api.GET)).toHaveBeenCalledWith(
      "/tickets/{ticket_id}",
      expect.objectContaining({ params: { path: { ticket_id: "TCK-2048" } } }),
    );
  });

  it("[AC-023] shows no attachments and no replies when there are none", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        id: "TCK-9000",
        subject: "A new ticket",
        description: "Just raised, nobody replied yet.",
        status: "Open",
        requester_id: "u_1",
        created_at: "2026-12-29T08:00:00Z",
        attachments: [],
        messages: [],
      }),
    );

    renderScreen("TCK-9000");

    expect(await screen.findByText("No files were attached.")).toBeInTheDocument();
    expect(screen.getByText("No replies yet")).toBeInTheDocument();
  });

  it("[AC-024] shows the server's access-denied message for a ticket the end-user did not raise", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiError({}, 403));

    renderScreen();

    expect(await screen.findByText("You may only view a ticket you raised.")).toBeInTheDocument();
  });

  it("shows the not-found message for a ticket that does not exist", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiError({}, 404));

    renderScreen();

    expect(await screen.findByText("No such ticket.")).toBeInTheDocument();
  });

  it("[AC-029] lets an agent change the status and shows the new status and last-updated time", async () => {
    mockGetByPath({
      me: apiOk({ id: "u_agent", email: "agent@example.com", role: "agent", plan: "pro" }),
      ticket: apiOk(TICKET),
    });
    // api.PATCH also types the unrelated /users/{user_id} update; cast past that overload
    // so the stub can answer in the ticket-status shape this screen actually calls.
    (
      vi.mocked(api.PATCH) as unknown as { mockResolvedValue: (v: unknown) => void }
    ).mockResolvedValue(
      apiOk({ id: "TCK-2048", status: "In Progress", updated_at: "2026-12-29T10:00:00Z" }),
    );

    renderScreen();
    await screen.findByText("CSV export fails on invoices over 500 rows");

    await userEvent.selectOptions(screen.getByLabelText("Change status"), "In Progress");
    await userEvent.click(screen.getByRole("button", { name: "Save status" }));

    expect(await screen.findByText("Status: In Progress")).toBeInTheDocument();
    expect(await screen.findByText("Last updated 2026-12-29T10:00:00Z")).toBeInTheDocument();
    expect(vi.mocked(api.PATCH)).toHaveBeenCalledWith(
      "/tickets/{ticket_id}/status",
      expect.objectContaining({
        params: { path: { ticket_id: "TCK-2048" } },
        body: { status: "In Progress" },
      }),
    );
  });

  it("[AC-029] shows the server's error message when the status change is refused", async () => {
    mockGetByPath({
      me: apiOk({ id: "u_agent", email: "agent@example.com", role: "agent", plan: "pro" }),
      ticket: apiOk(TICKET),
    });
    (
      vi.mocked(api.PATCH) as unknown as { mockResolvedValue: (v: unknown) => void }
    ).mockResolvedValue(apiError({ detail: "Not an allowed status." }, 422));

    renderScreen();
    await screen.findByText("CSV export fails on invoices over 500 rows");

    await userEvent.selectOptions(screen.getByLabelText("Change status"), "Closed");
    await userEvent.click(screen.getByRole("button", { name: "Save status" }));

    expect(await screen.findByText("Not an allowed status.")).toBeInTheDocument();
  });

  it("[AC-030] an end-user sees the current status with no control to change it", async () => {
    mockGetByPath({
      me: apiOk({ id: "u_1", email: "user@example.com", role: "end-user", plan: "free" }),
      ticket: apiOk(TICKET),
    });

    renderScreen();

    expect(await screen.findByText("Status: Open")).toBeInTheDocument();
    expect(screen.queryByLabelText("Change status")).not.toBeInTheDocument();
  });
});
