import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./TicketDetail";
import { api } from "@/api/client";
import { apiError, apiOk } from "@/api/test-responses";

vi.mock("@/api/client", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

function renderScreen(ticketId = "TCK-2048") {
  return render(
    <MemoryRouter initialEntries={[`/ticket-detail?id=${ticketId}`]}>
      <Screen />
    </MemoryRouter>,
  );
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
});
