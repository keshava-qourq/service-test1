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

const BASE_TICKET = {
  id: "TCK-2048",
  subject: "CSV export fails on invoices over 500 rows",
  description: "Every invoice export above roughly 500 rows returns an empty file.",
  status: "In Progress",
  requester_id: "u_1",
  created_at: "2026-12-22T09:14:00Z",
  attachments: [{ id: "att-301", filename: "csv-export-error.png" }],
  messages: [],
};

describe("Reply attachments", () => {
  it("[AC-017] attaches an allowed file and sends it to the server alongside the reply", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk(BASE_TICKET));
    vi.mocked(api.POST).mockResolvedValue(
      apiOk(
        { id: "m-9", author_id: "u_agent", body: "On it.", created_at: "2026-12-29T10:00:00Z" },
        201,
      ),
    );

    renderScreen();
    await screen.findByText("CSV export fails on invoices over 500 rows");

    const file = new File(["image-bytes"], "screenshot.png", { type: "image/png" });
    await userEvent.upload(screen.getByLabelText("Attach a file"), file);
    expect(await screen.findByText("screenshot.png")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Reply"), "On it.");
    await userEvent.click(screen.getByRole("button", { name: "Send reply" }));

    expect(await screen.findByLabelText("Reply")).toHaveValue("");

    const call = vi.mocked(api.POST).mock.calls[0];
    expect(call[0]).toBe("/tickets/{ticket_id}/replies");
    const body = call[1].body as unknown as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect(body.get("body")).toBe("On it.");
    expect((body.getAll("files")[0] as File).name).toBe("screenshot.png");
  });

  it("[AC-018] rejects a disallowed file type with a message explaining the limit, and still allows sending the reply without it", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk(BASE_TICKET));
    vi.mocked(api.POST).mockResolvedValue(
      apiOk(
        { id: "m-9", author_id: "u_agent", body: "On it.", created_at: "2026-12-29T10:00:00Z" },
        201,
      ),
    );

    renderScreen();
    await screen.findByText("CSV export fails on invoices over 500 rows");

    const file = new File(["video-bytes"], "screen-capture.mov", { type: "video/quicktime" });
    await userEvent.upload(screen.getByLabelText("Attach a file"), file, { applyAccept: false });

    expect(
      await screen.findByText(
        "screen-capture.mov was not attached. Attach PNG, JPG, PDF or DOCX up to 10 MB. Your reply can still be sent without it.",
      ),
    ).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Reply"), "On it.");
    await userEvent.click(screen.getByRole("button", { name: "Send reply" }));

    expect(await screen.findByLabelText("Reply")).toHaveValue("");
    expect(vi.mocked(api.POST)).toHaveBeenCalledWith(
      "/tickets/{ticket_id}/replies",
      expect.objectContaining({ body: { body: "On it." } }),
    );
  });

  it("shows the server's error when posting a reply is not permitted", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk(BASE_TICKET));
    vi.mocked(api.POST).mockResolvedValue(apiError({}, 403));

    renderScreen();
    await screen.findByText("CSV export fails on invoices over 500 rows");

    await userEvent.type(screen.getByLabelText("Reply"), "On it.");
    await userEvent.click(screen.getByRole("button", { name: "Send reply" }));

    expect(await screen.findByText("Your role does not allow this action.")).toBeInTheDocument();
  });
});

describe("Attachment download", () => {
  it("[AC-019] downloads an attachment through the server's time-limited URL", async () => {
    vi.mocked(api.GET).mockImplementation((path: string) => {
      if (path === "/attachments/{attachment_id}/download") {
        return Promise.resolve(
          apiOk({
            downloadUrl: "https://example-bucket.s3.amazonaws.com/att-301",
            expiresAt: "2026-12-29T11:00:00Z",
          }),
        );
      }
      return Promise.resolve(apiOk(BASE_TICKET));
    });
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    renderScreen();
    await screen.findByText("csv-export-error.png");

    await userEvent.click(screen.getByRole("button", { name: /Download/ }));

    expect(openSpy).toHaveBeenCalledWith(
      "https://example-bucket.s3.amazonaws.com/att-301",
      "_blank",
      "noopener,noreferrer",
    );
    expect(vi.mocked(api.GET)).toHaveBeenCalledWith(
      "/attachments/{attachment_id}/download",
      expect.objectContaining({ params: { path: { attachment_id: "att-301" } } }),
    );

    openSpy.mockRestore();
  });

  it("shows the server's error when the download link cannot be fetched", async () => {
    vi.mocked(api.GET).mockImplementation((path: string) => {
      if (path === "/attachments/{attachment_id}/download") {
        return Promise.resolve(apiError({}, 500));
      }
      return Promise.resolve(apiOk(BASE_TICKET));
    });

    renderScreen();
    await screen.findByText("csv-export-error.png");

    await userEvent.click(screen.getByRole("button", { name: /Download/ }));

    expect(
      await screen.findByText("Something went wrong getting the download link. Try again."),
    ).toBeInTheDocument();
  });
});
