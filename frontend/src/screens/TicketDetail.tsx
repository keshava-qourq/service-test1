// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
import React from "react";
import { useSearchParams } from "react-router-dom";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const { Empty, Select, Button, Label, Textarea } = UI;

const { FileText, AlertCircle, ArrowLeft, Upload, Trash, Download } = Icons;

// The four statuses an agent may move a ticket through (AC-029).
const STATUSES = ["Open", "In Progress", "Resolved", "Closed"];
const STATUS_SAVE_ERROR = "Could not change the status. Try again.";

// AC-017/AC-018: only these types, up to this size, may be attached to a ticket or reply.
const ALLOWED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".pdf", ".docx"];
const ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

function attachmentRejectionMessage(filename) {
  return (
    filename +
    " was not attached. Attach PNG, JPG, PDF or DOCX up to 10 MB. Your reply can still be sent without it."
  );
}

// Returns the rejection message for a file of a disallowed type or over the size limit,
// or "" when the file may be attached (AC-017, AC-018).
function validateAttachment(file) {
  const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
  const typeAllowed = ALLOWED_MIME_TYPES.includes(file.type) || ALLOWED_EXTENSIONS.includes(ext);
  if (!typeAllowed || file.size > MAX_ATTACHMENT_BYTES) {
    return attachmentRejectionMessage(file.name);
  }
  return "";
}

function formatFileSize(bytes) {
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return Math.max(1, Math.round(bytes / 1024)) + " KB";
}

const REPLY_NOT_PERMITTED_MESSAGE = "Your role does not allow this action.";
const REPLY_GENERIC_ERROR_MESSAGE = "Something went wrong posting your reply. Try again.";
const DOWNLOAD_GENERIC_ERROR_MESSAGE = "Something went wrong getting the download link. Try again.";

// Defined once at module scope, not inside Screen: a component re-created on every render
// would force React to remount its subtree (and lose focus in the reply textarea) on every
// keystroke.
function Section({ n, title, children }) {
  const line = brand.primaryColor;
  const label = "text-[11px] uppercase tracking-[0.16em]";
  return (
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
}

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

  const [replyBody, setReplyBody] = React.useState("");
  const [replyError, setReplyError] = React.useState("");
  const [replyAttachments, setReplyAttachments] = React.useState([]);
  const [replyAttachError, setReplyAttachError] = React.useState("");
  const [replySubmitting, setReplySubmitting] = React.useState(false);
  const [downloadError, setDownloadError] = React.useState("");
  const [downloadingId, setDownloadingId] = React.useState("");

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

  // AC-017/AC-018: each selected file is validated before it is kept; a rejected file
  // shows why, without blocking the reply from being sent.
  function handleReplyFileChange(event) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    let rejection = "";
    const accepted = [];
    for (const file of files) {
      const problem = validateAttachment(file);
      if (problem) {
        rejection = problem;
      } else if (
        !replyAttachments.some((f) => f.name === file.name) &&
        !accepted.some((f) => f.name === file.name)
      ) {
        accepted.push(file);
      }
    }
    setReplyAttachError(rejection);
    if (accepted.length > 0) setReplyAttachments((a) => a.concat(accepted));
  }

  async function submitReply(event) {
    event.preventDefault();
    const body = replyBody.trim();
    setReplyError("");
    if (!body) {
      setReplyError("Enter a reply.");
      return;
    }
    setReplySubmitting(true);
    let result;
    if (replyAttachments.length > 0) {
      const form = new FormData();
      form.append("body", body);
      replyAttachments.forEach((file) => form.append("files", file, file.name));
      result = await api.POST("/tickets/{ticket_id}/replies", {
        params: { path: { ticket_id: ticketId } },
        body: form,
      });
    } else {
      result = await api.POST("/tickets/{ticket_id}/replies", {
        params: { path: { ticket_id: ticketId } },
        body: { body },
      });
    }
    setReplySubmitting(false);
    const { data, error, response } = result;
    if (error || !data) {
      setReplyError(
        response.status === 403 ? REPLY_NOT_PERMITTED_MESSAGE : REPLY_GENERIC_ERROR_MESSAGE,
      );
      return;
    }
    setReplyBody("");
    setReplyAttachments([]);
    setReplyAttachError("");
    load();
  }

  // AC-019: an authorized user downloads an attachment through the time-limited URL the
  // server returns, never from a locally held key or preview.
  async function downloadAttachment(attachmentId) {
    setDownloadError("");
    setDownloadingId(attachmentId);
    const { data, error } = await api.GET("/attachments/{attachment_id}/download", {
      params: { path: { attachment_id: attachmentId } },
    });
    setDownloadingId("");
    if (error || !data) {
      setDownloadError(DOWNLOAD_GENERIC_ERROR_MESSAGE);
      return;
    }
    window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
  }

  const line = brand.primaryColor;
  const panel = {
    border: "3px solid " + line,
    boxShadow: "6px 6px 0 " + line,
    backgroundColor: brand.backgroundColor,
    borderRadius: 0,
  };
  const label = "text-[11px] uppercase tracking-[0.16em]";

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
                        <li
                          key={a.id}
                          className="flex items-center justify-between gap-3 py-1 text-sm"
                        >
                          <span className="flex items-center gap-3">
                            <FileText size={16} aria-hidden="true" />
                            <span>{a.filename}</span>
                          </span>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={downloadingId === a.id}
                            onClick={() => downloadAttachment(a.id)}
                          >
                            <Download size={14} aria-hidden="true" />
                            Download
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {downloadError && (
                    <p role="alert" className="mt-3 text-sm" style={{ color: brand.accentColor }}>
                      {downloadError}
                    </p>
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

            <Section n="03" title="Post a reply">
              <form className="space-y-4 p-5 lg:p-6" style={panel} onSubmit={submitReply}>
                <div>
                  <Label htmlFor="reply-body">Reply</Label>
                  <Textarea
                    id="reply-body"
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    className="mt-2"
                  />
                  {replyError && (
                    <p role="alert" className="mt-2 text-sm" style={{ color: brand.accentColor }}>
                      {replyError}
                    </p>
                  )}
                </div>

                <div className="border-t-[3px] pt-4" style={{ borderColor: line }}>
                  <h3 className={label} style={{ color: brand.neutralColor }}>
                    Attachments (optional)
                  </h3>
                  <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
                    PNG, JPG, PDF or DOCX, up to 10 MB each.
                  </p>
                  {replyAttachments.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {replyAttachments.map((f) => (
                        <li
                          key={f.name}
                          className="flex items-center justify-between gap-4 text-sm"
                        >
                          <span className="flex items-center gap-2">
                            <FileText size={15} aria-hidden="true" />
                            {f.name}
                          </span>
                          <span className="flex items-center gap-3">
                            <span style={{ color: brand.neutralColor }}>
                              {formatFileSize(f.size)}
                            </span>
                            <button
                              type="button"
                              aria-label={"Remove " + f.name}
                              onClick={() =>
                                setReplyAttachments(
                                  replyAttachments.filter((x) => x.name !== f.name),
                                )
                              }
                            >
                              <Trash size={15} aria-hidden="true" />
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {replyAttachError && (
                    <p role="alert" className="mt-3 text-sm" style={{ color: brand.accentColor }}>
                      {replyAttachError}
                    </p>
                  )}
                  <Label
                    htmlFor="reply-attachments"
                    className="mt-3 inline-flex w-fit cursor-pointer items-center gap-2 px-4 py-2 text-sm font-semibold"
                    style={{ border: "3px solid " + line, borderRadius: 0 }}
                  >
                    <Upload size={15} aria-hidden="true" /> Attach a file
                  </Label>
                  <input
                    id="reply-attachments"
                    type="file"
                    multiple
                    accept={ALLOWED_EXTENSIONS.concat(ALLOWED_MIME_TYPES).join(",")}
                    onChange={handleReplyFileChange}
                    className="sr-only"
                  />
                </div>

                <Button type="submit" disabled={replySubmitting}>
                  {replySubmitting ? "Please wait..." : "Send reply"}
                </Button>
              </form>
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
