// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
import React from "react";
import { useSearchParams } from "react-router-dom";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const { Empty, Select, Button } = UI;

const { FileText, AlertCircle, ArrowLeft } = Icons;

// The four statuses an agent may move a ticket through (AC-029).
const STATUSES = ["Open", "In Progress", "Resolved", "Closed"];
const STATUS_SAVE_ERROR = "Could not change the status. Try again.";

const tint = (hex, a) => {
  const h = hex.replace("#", "");
  const n = parseInt(
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h,
    16,
  );
  return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
};

// The two error responses GET /tickets/{id} can return: the exact wording the backend
// sends (backend/app/errors.py), shown as-is rather than guessed from the response body,
// since the API spec declares no body for them.
const ACCESS_DENIED_MESSAGE = "You may only view a ticket you raised.";
const NOT_FOUND_MESSAGE = "No such ticket.";
const GENERIC_ERROR_MESSAGE = "Something went wrong loading this ticket. Try again.";

export default function Screen() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const ticketId = searchParams.get("id") ?? "";

  const [state, setState] = React.useState("loading");
  const [ticket, setTicket] = React.useState(null);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [viewerRole, setViewerRole] = React.useState(null);
  const [statusDraft, setStatusDraft] = React.useState("");
  const [statusSaving, setStatusSaving] = React.useState(false);
  const [statusError, setStatusError] = React.useState("");
  const [lastUpdatedAt, setLastUpdatedAt] = React.useState(null);

  React.useEffect(() => {
    let active = true;
    api.GET("/auth/me").then(({ data }) => {
      if (active && data) setViewerRole(data.role);
    });
    return () => {
      active = false;
    };
  }, []);

  const load = React.useCallback(() => {
    if (!ticketId) {
      setState("missing");
      return;
    }
    let active = true;
    setState("loading");
    api
      .GET("/tickets/{ticket_id}", { params: { path: { ticket_id: ticketId } } })
      .then(({ data, error, response }) => {
        if (!active) return;
        if (error || !data) {
          if (response.status === 403) {
            setErrorMessage(ACCESS_DENIED_MESSAGE);
            setState("error");
          } else if (response.status === 404) {
            setErrorMessage(NOT_FOUND_MESSAGE);
            setState("error");
          } else {
            setErrorMessage(GENERIC_ERROR_MESSAGE);
            setState("error");
          }
          return;
        }
        setTicket(data);
        setStatusDraft(data.status);
        setState("ready");
      });
    return () => {
      active = false;
    };
  }, [ticketId]);

  React.useEffect(() => load(), [load]);

  const saveStatus = () => {
    setStatusSaving(true);
    setStatusError("");
    api
      .PATCH("/tickets/{ticket_id}/status", {
        params: { path: { ticket_id: ticket.id } },
        body: { status: statusDraft },
      })
      .then(({ data, error }) => {
        setStatusSaving(false);
        if (error || !data) {
          setStatusError(error?.detail ?? STATUS_SAVE_ERROR);
          return;
        }
        setTicket((t) => ({ ...t, status: data.status }));
        setLastUpdatedAt(data.updated_at);
      });
  };

  const canChangeStatus = viewerRole === "agent" || viewerRole === "admin";

  const line = brand.primaryColor;
  const panel = {
    border: "3px solid " + line,
    boxShadow: "6px 6px 0 " + line,
    backgroundColor: brand.backgroundColor,
    borderRadius: 0,
  };
  const label = "text-[11px] uppercase tracking-[0.16em]";

  const Section = ({ n, title, children }) => (
    <section className="space-y-4">
      <div
        className="flex flex-wrap items-end justify-between gap-3 border-b-[3px] pb-2"
        style={{ borderColor: line }}
      >
        <h2 className="flex items-baseline gap-3" style={{ fontFamily: brand.fontHeading }}>
          <span className={label} style={{ color: brand.neutralColor, fontFamily: brand.fontBody }}>
            {n}
          </span>
          <span className="text-2xl">{title}</span>
        </h2>
      </div>
      {children}
    </section>
  );

  return (
    <div
      className="px-5 py-8 lg:px-10 lg:py-12"
      style={{ fontFamily: brand.fontBody, color: line, fontVariantNumeric: "tabular-nums" }}
    >
      <div className="mx-auto max-w-5xl space-y-8">
        <nav aria-label="Breadcrumb" className={label} style={{ color: brand.neutralColor }}>
          <button
            type="button"
            className="underline underline-offset-4"
            onClick={() => navigate("dashboard")}
          >
            My tickets
          </button>
          <span aria-hidden="true" className="px-2">
            /
          </span>
          <span>{ticketId || "Ticket"}</span>
        </nav>

        {state === "loading" ? (
          <p role="status" className="text-sm" style={{ color: brand.neutralColor }}>
            Loading the ticket…
          </p>
        ) : state === "missing" ? (
          <Empty
            title="No ticket selected"
            description="Open a ticket from your ticket list to see its detail."
          />
        ) : state === "error" ? (
          <div className="p-6 lg:p-8" style={panel} role="alert">
            <div className="flex items-start gap-4">
              <AlertCircle size={22} aria-hidden="true" style={{ color: brand.accentColor }} />
              <p className="text-sm leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        ) : (
          <>
            <header className="space-y-5">
              <div className="max-w-2xl space-y-3">
                <p className={label} style={{ color: brand.neutralColor }}>
                  Ticket {ticket.id}
                </p>
                <h1
                  className="text-4xl leading-[1.05] lg:text-5xl"
                  style={{ fontFamily: brand.fontHeading }}
                >
                  {ticket.subject}
                </h1>
              </div>
              <span
                className="inline-block px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ backgroundColor: line, color: brand.backgroundColor }}
              >
                Status: {ticket.status}
              </span>
              {canChangeStatus ? (
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="ticket-status"
                    className={label}
                    style={{ color: brand.neutralColor }}
                  >
                    Change status
                  </label>
                  <Select
                    id="ticket-status"
                    aria-label="Change status"
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value)}
                    options={STATUSES.map((s) => ({ value: s, label: s }))}
                    className="w-44"
                  />
                  <Button
                    type="button"
                    onClick={saveStatus}
                    disabled={statusSaving || statusDraft === ticket.status}
                  >
                    {statusSaving ? "Saving…" : "Save status"}
                  </Button>
                  {lastUpdatedAt ? (
                    <span className="text-xs" style={{ color: brand.neutralColor }}>
                      Last updated {lastUpdatedAt}
                    </span>
                  ) : null}
                </div>
              ) : null}
              {statusError ? (
                <p role="alert" className="text-sm" style={{ color: brand.accentColor }}>
                  {statusError}
                </p>
              ) : null}
            </header>

            <Section n="01" title="The request">
              <div className="p-5 lg:p-6" style={panel}>
                <p className="text-[15px] leading-relaxed">{ticket.description}</p>
                <p className={"mt-5 " + label} style={{ color: brand.neutralColor }}>
                  Opened {ticket.created_at}
                </p>
                <div className="mt-5 border-t-[3px] pt-4" style={{ borderColor: line }}>
                  <h3 className={label + " mb-3"} style={{ color: brand.neutralColor }}>
                    Attachments ({ticket.attachments.length})
                  </h3>
                  {ticket.attachments.length === 0 ? (
                    <p className="text-sm" style={{ color: brand.neutralColor }}>
                      No files were attached.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {ticket.attachments.map((a) => (
                        <li key={a.id} className="flex items-center gap-3 py-1 text-sm">
                          <FileText size={16} aria-hidden="true" />
                          <span>{a.filename}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Section>

            <Section n="02" title="Conversation">
              {ticket.messages.length === 0 ? (
                <Empty
                  title="No replies yet"
                  description="Nobody has written on this ticket since it was raised."
                />
              ) : (
                <ol className="space-y-1">
                  {ticket.messages.map((m) => (
                    <li
                      key={m.id}
                      className="py-5"
                      style={{ borderTop: "1px dashed " + tint(line, 0.3) }}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm font-semibold">{m.author_id}</span>
                        <span className="text-xs" style={{ color: brand.neutralColor }}>
                          {m.created_at}
                        </span>
                      </div>
                      <p className="mt-2 text-[15px] leading-relaxed">{m.body}</p>
                    </li>
                  ))}
                </ol>
              )}
            </Section>

            <button
              type="button"
              className="inline-flex items-center gap-2 text-sm underline underline-offset-4"
              onClick={() => navigate("dashboard")}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back to tickets
            </button>
          </>
        )}
      </div>
    </div>
  );
}
