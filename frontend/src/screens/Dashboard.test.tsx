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

async function openMyTickets() {
  await userEvent.click(screen.getByRole("button", { name: "My tickets" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.GET).mockResolvedValue(apiOk({ items: [], total: 0 }));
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

describe("Ticket attachments", () => {
  it("[AC-017] attaches an allowed file and sends it to the server alongside the ticket", async () => {
    vi.mocked(api.POST).mockResolvedValue(
      apiOk(
        {
          id: "TCK-4001",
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

    const file = new File(["image-bytes"], "screenshot.png", { type: "image/png" });
    await userEvent.upload(screen.getByLabelText("Attach a file"), file);

    expect(await screen.findByText("screenshot.png")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Subject *"), "Printer offline");
    await userEvent.type(
      screen.getByLabelText("Description *"),
      "The third-floor printer stopped responding this morning.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send to the queue" }));

    expect(await screen.findByText(/TCK-4001 is open/)).toBeInTheDocument();

    const call = vi.mocked(api.POST).mock.calls[0];
    expect(call[0]).toBe("/tickets");
    const body = call[1].body as unknown as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect(body.get("subject")).toBe("Printer offline");
    expect((body.getAll("files")[0] as File).name).toBe("screenshot.png");
  });

  it("[AC-018] rejects a disallowed file type with a message explaining the limit, and still submits the ticket without it", async () => {
    vi.mocked(api.POST).mockResolvedValue(
      apiOk(
        {
          id: "TCK-4002",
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

    const file = new File(["video-bytes"], "screen-capture.mov", { type: "video/quicktime" });
    await userEvent.upload(screen.getByLabelText("Attach a file"), file, { applyAccept: false });

    expect(
      await screen.findByText(
        "screen-capture.mov was not attached. Attach PNG, JPG, PDF or DOCX up to 10 MB. Your ticket can still be sent without it.",
      ),
    ).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Subject *"), "Printer offline");
    await userEvent.type(
      screen.getByLabelText("Description *"),
      "The third-floor printer stopped responding this morning.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send to the queue" }));

    expect(await screen.findByText(/TCK-4002 is open/)).toBeInTheDocument();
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

  it("[AC-018] rejects a file over the size limit with a message explaining the limit", async () => {
    renderScreen();
    await openForm();

    const file = new File(["x"], "december-statement.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: 11 * 1024 * 1024 });
    await userEvent.upload(screen.getByLabelText("Attach a file"), file);

    expect(
      await screen.findByText(
        "december-statement.pdf was not attached. Attach PNG, JPG, PDF or DOCX up to 10 MB. Your ticket can still be sent without it.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("december-statement.pdf")).not.toBeInTheDocument();
  });
});

describe("My tickets list", () => {
  it("[AC-020] shows only my own tickets with subject, status and last-updated, most recently updated first", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        items: [
          {
            id: "TCK-3002",
            subject: "VPN drops after 18:00",
            status: "In Progress",
            requesterEmail: "dana.okonkwo@northlight.co.uk",
            updatedAt: "2026-12-29T09:30:00Z",
          },
          {
            id: "TCK-3001",
            subject: "Laptop keyboard replacement",
            status: "Open",
            requesterEmail: "dana.okonkwo@northlight.co.uk",
            updatedAt: "2026-12-28T11:00:00Z",
          },
        ],
        total: 2,
      }),
    );

    renderScreen();
    await openMyTickets();

    const firstRow = await screen.findByText("VPN drops after 18:00");
    expect(firstRow).toBeInTheDocument();
    expect(screen.getByText("Laptop keyboard replacement")).toBeInTheDocument();
    expect(screen.getAllByText("In Progress").length).toBeGreaterThan(0);

    const rows = screen.getAllByRole("row");
    // header row plus the two ticket rows, most recently updated first
    expect(rows[1]).toHaveTextContent("VPN drops after 18:00");
    expect(rows[2]).toHaveTextContent("Laptop keyboard replacement");

    expect(vi.mocked(api.GET)).toHaveBeenCalledWith(
      "/tickets",
      expect.objectContaining({ params: { query: { page: 1, page_size: 10 } } }),
    );
  });

  it("[AC-021] shows an empty-state message inviting me to raise a ticket when I have none", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk({ items: [], total: 0 }));

    renderScreen();
    await openMyTickets();

    expect(await screen.findByText("You have not raised a ticket yet")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Raise a ticket/ }).length).toBeGreaterThan(0);
  });

  it("[AC-022] paginates the list at a fixed page size", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        items: [
          {
            id: "TCK-3001",
            subject: "Laptop keyboard replacement",
            status: "Open",
            requesterEmail: "dana.okonkwo@northlight.co.uk",
            updatedAt: "2026-12-28T11:00:00Z",
          },
        ],
        total: 25,
      }),
    );

    renderScreen();
    await openMyTickets();

    expect(await screen.findByText("Page 1 of 3")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Page 2 of 3")).toBeInTheDocument();
    expect(vi.mocked(api.GET)).toHaveBeenLastCalledWith(
      "/tickets",
      expect.objectContaining({ params: { query: { page: 2, page_size: 10 } } }),
    );
  });

  it("[AC-020] shows the server's error when the list fails to load", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiError({}, 500));

    renderScreen();
    await openMyTickets();

    expect(await screen.findByText("Your tickets did not load")).toBeInTheDocument();
  });
});
