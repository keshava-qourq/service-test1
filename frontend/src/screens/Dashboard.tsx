// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataTable, DataForm } from "@/blocks";
import { api } from "@/api/client";

const { Button, Input, Label, Tabs, Empty, Table, THead, TBody, TR, TH, TD } = UI;

const { Plus, Search, Check, X, FileText, Clock, Trash, Upload, AlertCircle, CheckCircle } = Icons;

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
    " was not attached. Attach PNG, JPG, PDF or DOCX up to 10 MB. Your ticket can still be sent without it."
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

// Dashboard & Tickets -- counts ledger, agent queue / own tickets, typo-tolerant search, raise a ticket.
const USER = {
  name: "Dana Okonkwo",
  email: "dana.okonkwo@northlight.co.uk",
  role: "Support agent",
};
const TODAY = "Tuesday 29 December 2026";

const STATUSES = ["Open", "In Progress", "Resolved", "Closed"];

// Fixed page size for the signed-in end-user's own tickets list (AC-022).
const MINE_PAGE_SIZE = 10;

const QUEUE_COLUMNS = [
  { key: "id", label: "Ticket" },
  { key: "subject", label: "Subject" },
  { key: "requester", label: "Requester" },
  { key: "status", label: "Status" },
  { key: "updated", label: "Last updated" },
];

function lev(a, b) {
  const m = [];
  for (let i = 0; i <= b.length; i++) m[i] = [i];
  for (let j = 0; j <= a.length; j++) m[0][j] = j;
  for (let i = 1; i <= b.length; i++)
    for (let j = 1; j <= a.length; j++)
      m[i][j] =
        b[i - 1] === a[j - 1]
          ? m[i - 1][j - 1]
          : Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1);
  return m[b.length][a.length];
}

function searchRows(rows, q) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return { rows, corrections: [] };
  const fixed = {};
  const out = rows.filter((r) => {
    const hay = [r.id, r.subject, r.requester || "", r.status].join(" ").toLowerCase();
    const words = hay.split(/[^a-z0-9]+/).filter(Boolean);
    return terms.every((t) => {
      if (hay.includes(t)) return true;
      const near = words.find(
        (w) => Math.abs(w.length - t.length) <= 2 && lev(w, t) <= (t.length > 5 ? 2 : 1),
      );
      if (near) {
        fixed[t] = near;
        return true;
      }
      return false;
    });
  });
  return { rows: out, corrections: Object.keys(fixed).map((k) => ({ from: k, to: fixed[k] })) };
}

const HARD = {
  border: "3px solid " + brand.primaryColor,
  boxShadow: "6px 6px 0 " + brand.primaryColor,
  borderRadius: 0,
};
const MONO_LABEL = "text-xs uppercase tracking-[0.18em]";

function CountCell({ label, value, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="flex min-h-[104px] flex-col justify-between px-4 py-4 text-left transition-colors duration-150 focus:outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-6px]"
      style={{
        backgroundColor: selected ? brand.primaryColor : brand.backgroundColor,
        color: selected ? brand.backgroundColor : brand.primaryColor,
        outlineColor: brand.accentColor,
      }}
    >
      <span className={MONO_LABEL}>{label}</span>
      <span className="flex items-end justify-between gap-2">
        <span
          className="text-4xl leading-none"
          style={{ fontFamily: brand.fontHeading, fontVariantNumeric: "tabular-nums" }}
        >
          {value}
        </span>
        <span
          className={
            "flex items-center gap-1 text-xs uppercase tracking-[0.14em] " +
            (selected ? "" : "invisible")
          }
          style={{ color: selected ? brand.backgroundColor : "transparent" }}
        >
          <Check size={13} aria-hidden="true" /> Filtered
        </span>
      </span>
    </button>
  );
}

export default function Screen() {
  const navigate = useNavigate();
  const [tab, setTab] = React.useState("queue");
  const [status, setStatus] = React.useState("All");
  const [query, setQuery] = React.useState("");
  const [formOpen, setFormOpen] = React.useState(false);
  const [attachments, setAttachments] = React.useState([]);
  const [attachError, setAttachError] = React.useState("");
  const [queue, setQueue] = React.useState([]);
  const [queueState, setQueueState] = React.useState("loading"); // loading | ready | error
  const [flash, setFlash] = React.useState("");
  const [fresh, setFresh] = React.useState(false);
  const [confirmOut, setConfirmOut] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");

  // The signed-in end-user's own tickets (AC-020, AC-021, AC-022): loaded from the
  // server, one page at a time, never from sample data.
  const [mineItems, setMineItems] = React.useState([]);
  const [mineTotal, setMineTotal] = React.useState(0);
  const [minePage, setMinePage] = React.useState(1);
  const [mineLoad, setMineLoad] = React.useState("loading"); // loading | error | ready

  const isMine = tab === "mine";
  const listState = isMine ? "ready" : queueState;
  const byStatus = status === "All" ? queue : queue.filter((r) => r.status === status);
  const found = searchRows(byStatus, query);
  const visible = found.rows.slice(0, 8);

  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = queue.filter((r) => r.status === s).length;
    return acc;
  }, {});
  const total = STATUSES.reduce((n, s) => n + counts[s], 0);
  const minePages = Math.max(1, Math.ceil(mineTotal / MINE_PAGE_SIZE));

  const loadMine = React.useCallback((page) => {
    setMineLoad("loading");
    api
      .GET("/tickets", { params: { query: { page, page_size: MINE_PAGE_SIZE } } })
      .then(({ data, error }) => {
        if (error || !data) {
          setMineLoad("error");
          return;
        }
        setMineItems(data.items);
        setMineTotal(data.total);
        setMineLoad("ready");
      });
  }, []);

  React.useEffect(() => {
    if (tab === "mine") loadMine(minePage);
  }, [tab, minePage, loadMine]);

  const loadQueue = React.useCallback(() => {
    setQueueState("loading");
    api
      .GET("/tickets", { params: { query: { page: 1, page_size: 100 } } })
      .then(({ data, error }) => {
        if (error || !data) {
          setQueueState("error");
          return;
        }
        setQueue(
          (data.items ?? []).map((t) => ({
            id: t.id,
            subject: t.subject,
            requester: t.requesterEmail,
            status: t.status,
            updated: new Date(t.updatedAt).toLocaleString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
          })),
        );
        setQueueState("ready");
      });
  }, []);

  React.useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  function switchTab(key) {
    setTab(key);
    setStatus("All");
    setQuery("");
  }

  // AC-017/AC-018: each selected file is validated before it is kept; a rejected file
  // shows why, without blocking the rest of the form.
  function handleFileChange(event) {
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
        !attachments.some((f) => f.name === file.name) &&
        !accepted.some((f) => f.name === file.name)
      ) {
        accepted.push(file);
      }
    }
    setAttachError(rejection);
    if (accepted.length > 0) setAttachments((a) => a.concat(accepted));
  }

  async function createTicket(values) {
    setSubmitError("");
    let result;
    if (attachments.length > 0) {
      const body = new FormData();
      body.append("subject", values.subject);
      body.append("description", values.description);
      attachments.forEach((file) => body.append("files", file, file.name));
      result = await api.POST("/tickets", { body });
    } else {
      result = await api.POST("/tickets", {
        body: { subject: values.subject, description: values.description },
      });
    }
    const { data, error } = result;
    if (error || !data) {
      setSubmitError("Something went wrong creating your ticket. Try again.");
      return;
    }
    const updated = new Date(data.created_at).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const row = {
      id: data.id,
      subject: data.subject,
      requester: USER.name,
      status: data.status,
      files: String(attachments.length),
      updated,
    };
    setQueue([row].concat(queue).slice(0, 8));
    setFlash(
      data.id +
        " is open" +
        (attachments.length
          ? " with " + attachments.length + " attachment" + (attachments.length > 1 ? "s" : "")
          : "") +
        ". It sits at the top of the queue until an agent picks it up.",
    );
    setAttachments([]);
    setAttachError("");
    setFormOpen(false);
    setTab("mine");
    setStatus("All");
    setQuery("");
    setMinePage(1);
    loadMine(1);
  }

  return (
    <div
      className="min-h-full px-4 py-8 sm:px-8"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
      }}
    >
      <style>{`@keyframes deskIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
      .desk-in{animation:deskIn 180ms ease-out}
      @media (prefers-reduced-motion:reduce){.desk-in{animation:none}}`}</style>

      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <header
          className="flex flex-wrap items-end justify-between gap-6 border-b-[3px] pb-6"
          style={{ borderColor: brand.primaryColor }}
        >
          <div>
            <p className={MONO_LABEL} style={{ color: brand.neutralColor }}>
              {TODAY}
            </p>
            <h1
              className="mt-2 text-4xl leading-none sm:text-5xl"
              style={{ fontFamily: brand.fontHeading }}
            >
              Dashboard &amp; tickets
            </h1>
            <p className="mt-3 text-sm" style={{ color: brand.neutralColor }}>
              {USER.name} / {USER.role} / {USER.email}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              onClick={() => setConfirmOut(true)}
              style={{ borderRadius: 0 }}
            >
              Sign out
            </Button>
            <Button
              onClick={() => {
                setFormOpen((o) => !o);
                setFlash("");
              }}
              aria-expanded={formOpen}
              className="font-semibold"
              style={{
                backgroundColor: brand.accentColor,
                color: brand.backgroundColor,
                borderRadius: 0,
                boxShadow: "4px 4px 0 " + brand.primaryColor,
              }}
            >
              <Plus size={15} aria-hidden="true" /> Raise a ticket
            </Button>
          </div>
        </header>

        {confirmOut && (
          <div
            className="desk-in mt-6 flex flex-wrap items-center justify-between gap-4 p-4"
            style={HARD}
          >
            <p className="text-sm">
              End this session now? You will need your email and password to get back in.
            </p>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => setConfirmOut(false)}
                style={{ borderRadius: 0 }}
              >
                Keep me signed in
              </Button>
              <Button
                onClick={() => navigate("login")}
                style={{
                  borderRadius: 0,
                  backgroundColor: brand.primaryColor,
                  color: brand.backgroundColor,
                }}
              >
                Sign out
              </Button>
            </div>
          </div>
        )}

        {flash && (
          <div
            className="desk-in mt-6 flex items-start justify-between gap-4 p-4"
            style={{ ...HARD, borderLeft: "10px solid " + brand.accentColor }}
          >
            <p className="flex items-start gap-2 text-sm">
              <CheckCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>{flash}</span>
            </p>
            <button
              type="button"
              onClick={() => setFlash("")}
              aria-label="Dismiss this message"
              className="p-2 focus:outline-none focus-visible:outline focus-visible:outline-[3px]"
              style={{ outlineColor: brand.accentColor }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Raise a ticket */}
        {formOpen && (
          <section className="desk-in mt-8 p-6" style={HARD} aria-labelledby="raise-heading">
            <h2 id="raise-heading" className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
              Raise a ticket
            </h2>
            <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
              Subject and description are both needed. It opens with status Open.
            </p>
            <div className="mt-6">
              <DataForm
                fields={[
                  {
                    key: "subject",
                    label: "Subject",
                    required: true,
                    placeholder: "One line that names the problem",
                  },
                  {
                    key: "description",
                    label: "Description",
                    type: "textarea",
                    required: true,
                    placeholder:
                      "What happened, what you expected, and any ticket or invoice numbers.",
                  },
                ]}
                submitLabel="Send to the queue"
                successMessage=""
                onSubmit={createTicket}
              />
              {submitError && (
                <p
                  className="desk-in mt-4 flex items-start gap-2 p-3 text-sm"
                  style={{ border: "3px solid " + brand.primaryColor }}
                >
                  <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>{submitError}</span>
                </p>
              )}
            </div>
            <div className="mt-6 border-t-[3px] pt-5" style={{ borderColor: brand.primaryColor }}>
              <h3 className={MONO_LABEL}>Attachments (optional)</h3>
              <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
                PNG, JPG, PDF or DOCX, up to 10 MB each.
              </p>
              {attachments.length > 0 && (
                <ul className="mt-4 divide-y" style={{ borderColor: brand.primaryColor }}>
                  {attachments.map((f) => (
                    <li
                      key={f.name}
                      className="desk-in flex items-center justify-between gap-4 py-3 text-sm"
                    >
                      <span className="flex items-center gap-2">
                        <FileText size={15} aria-hidden="true" />
                        {f.name}
                      </span>
                      <span className="flex items-center gap-4">
                        <span
                          style={{ fontVariantNumeric: "tabular-nums", color: brand.neutralColor }}
                        >
                          {formatFileSize(f.size)}
                        </span>
                        <button
                          type="button"
                          aria-label={"Remove " + f.name}
                          onClick={() =>
                            setAttachments(attachments.filter((x) => x.name !== f.name))
                          }
                          className="p-2 focus:outline-none focus-visible:outline focus-visible:outline-[3px]"
                          style={{ outlineColor: brand.accentColor }}
                        >
                          <Trash size={15} aria-hidden="true" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {attachError && (
                <p
                  className="desk-in mt-4 flex items-start gap-2 p-3 text-sm"
                  style={{ border: "3px solid " + brand.primaryColor }}
                >
                  <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>{attachError}</span>
                </p>
              )}
              <Label
                htmlFor="raise-ticket-attachments"
                className="mt-4 inline-flex w-fit cursor-pointer items-center gap-2 px-4 py-2 text-sm font-semibold"
                style={{ border: "3px solid " + brand.primaryColor, borderRadius: 0 }}
              >
                <Upload size={15} aria-hidden="true" /> Attach a file
              </Label>
              <input
                id="raise-ticket-attachments"
                type="file"
                multiple
                accept={ALLOWED_EXTENSIONS.concat(ALLOWED_MIME_TYPES).join(",")}
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>
          </section>
        )}

        {/* Counts ledger (ticket queue only; the end-user's own list has no breakdown) */}
        {!isMine && (
          <section className="mt-10" aria-labelledby="counts-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2
                id="counts-heading"
                className="text-2xl"
                style={{ fontFamily: brand.fontHeading }}
              >
                All tickets by status
              </h2>
              <p className="flex items-center gap-2 text-xs" style={{ color: brand.neutralColor }}>
                <Clock size={13} aria-hidden="true" />
                {fresh ? "Counts recomputed just now" : "Counts served from cache, 4 minutes old"}
                <button
                  type="button"
                  onClick={() => setFresh(true)}
                  className="underline underline-offset-4 focus:outline-none focus-visible:outline focus-visible:outline-[3px]"
                  style={{ outlineColor: brand.accentColor, color: brand.primaryColor }}
                >
                  Recompute
                </button>
              </p>
            </div>

            {listState === "loading" ? (
              <div
                className="mt-4 grid grid-cols-2 gap-[3px] md:grid-cols-5"
                style={{ ...HARD, backgroundColor: brand.primaryColor }}
                aria-busy="true"
              >
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-[104px] animate-pulse"
                    style={{ backgroundColor: brand.backgroundColor, opacity: 0.6 }}
                  />
                ))}
              </div>
            ) : listState === "error" ? (
              <div className="mt-4 p-6" style={HARD}>
                <h3
                  className="flex items-center gap-2 text-lg"
                  style={{ fontFamily: brand.fontHeading }}
                >
                  <AlertCircle size={18} aria-hidden="true" /> The ticket queue did not load
                </h3>
                <p className="mt-3 max-w-xl text-sm" style={{ color: brand.neutralColor }}>
                  Something went wrong fetching the tickets. Your search text and filter are kept.
                </p>
                <Button
                  className="mt-5"
                  onClick={() => loadQueue()}
                  style={{
                    borderRadius: 0,
                    backgroundColor: brand.primaryColor,
                    color: brand.backgroundColor,
                  }}
                >
                  Try again
                </Button>
              </div>
            ) : (
              <div
                className="mt-4 grid grid-cols-2 gap-[3px] md:grid-cols-5"
                style={{ ...HARD, backgroundColor: brand.primaryColor }}
              >
                <CountCell
                  label="All"
                  value={total}
                  selected={status === "All"}
                  onSelect={() => setStatus("All")}
                />
                {STATUSES.map((s) => (
                  <CountCell
                    key={s}
                    label={s}
                    value={counts[s]}
                    selected={status === s}
                    onSelect={() => setStatus(status === s ? "All" : s)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* List */}
        <section className="mt-10" aria-labelledby="list-heading">
          <h2 id="list-heading" className="sr-only">
            Ticket list
          </h2>
          <Tabs
            tabs={[
              { key: "queue", label: "Ticket queue" },
              { key: "mine", label: "My tickets" },
            ]}
            active={tab}
            onChange={switchTab}
          />

          <div className="mt-6 p-5 sm:p-6" style={HARD}>
            {isMine ? (
              <>
                <div
                  className="flex flex-wrap items-end justify-between gap-4 border-b-[3px] pb-5"
                  style={{ borderColor: brand.primaryColor }}
                >
                  <div>
                    <h3 className={MONO_LABEL} style={{ color: brand.neutralColor }}>
                      My tickets
                    </h3>
                    <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
                      Most recently updated first.
                    </p>
                  </div>
                  {mineLoad === "ready" && mineItems.length > 0 && (
                    <p
                      className={MONO_LABEL}
                      style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
                    >
                      {mineTotal} ticket{mineTotal === 1 ? "" : "s"}
                    </p>
                  )}
                </div>

                <div className="mt-5">
                  {mineLoad === "loading" ? (
                    <div className="space-y-2" aria-busy="true">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className="h-10 animate-pulse"
                          style={{ backgroundColor: brand.primaryColor, opacity: 0.15 }}
                        />
                      ))}
                    </div>
                  ) : mineLoad === "error" ? (
                    <div className="p-6" style={HARD}>
                      <h3
                        className="flex items-center gap-2 text-lg"
                        style={{ fontFamily: brand.fontHeading }}
                      >
                        <AlertCircle size={18} aria-hidden="true" /> Your tickets did not load
                      </h3>
                      <p className="mt-3 max-w-xl text-sm" style={{ color: brand.neutralColor }}>
                        The request for your tickets failed. Try again.
                      </p>
                      <Button
                        className="mt-5"
                        onClick={() => loadMine(minePage)}
                        style={{
                          borderRadius: 0,
                          backgroundColor: brand.primaryColor,
                          color: brand.backgroundColor,
                        }}
                      >
                        Try again
                      </Button>
                    </div>
                  ) : mineItems.length === 0 ? (
                    <Empty
                      title="You have not raised a ticket yet"
                      description="When something breaks, write it down here. An agent picks it up from the queue and you get an email when they reply."
                      action={
                        <Button
                          onClick={() => setFormOpen(true)}
                          style={{
                            borderRadius: 0,
                            backgroundColor: brand.accentColor,
                            color: brand.backgroundColor,
                          }}
                        >
                          <Plus size={15} aria-hidden="true" /> Raise a ticket
                        </Button>
                      }
                    />
                  ) : (
                    <>
                      <Table>
                        <THead>
                          <TR>
                            <TH>Subject</TH>
                            <TH>Status</TH>
                            <TH>Last updated</TH>
                          </TR>
                        </THead>
                        <TBody>
                          {mineItems.map((t) => (
                            <TR
                              key={t.id}
                              className="cursor-pointer"
                              onClick={() => navigate("ticket-detail")}
                            >
                              <TD>{t.subject}</TD>
                              <TD>{t.status}</TD>
                              <TD style={{ fontVariantNumeric: "tabular-nums" }}>
                                {new Date(t.updatedAt).toLocaleString("en-GB", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </TD>
                            </TR>
                          ))}
                        </TBody>
                      </Table>
                      <nav
                        aria-label="Pages"
                        className="mt-4 flex items-center justify-between gap-4 text-xs"
                        style={{ color: brand.neutralColor }}
                      >
                        <span>
                          Page {minePage} of {minePages}
                        </span>
                        <span className="flex gap-2">
                          <Button
                            variant="secondary"
                            disabled={minePage <= 1}
                            onClick={() => setMinePage((p) => Math.max(1, p - 1))}
                            style={{ borderRadius: 0 }}
                          >
                            Previous
                          </Button>
                          <Button
                            variant="secondary"
                            disabled={minePage >= minePages}
                            onClick={() => setMinePage((p) => Math.min(minePages, p + 1))}
                            style={{ borderRadius: 0 }}
                          >
                            Next
                          </Button>
                        </span>
                      </nav>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <div
                  className="flex flex-wrap items-end justify-between gap-4 border-b-[3px] pb-5"
                  style={{ borderColor: brand.primaryColor }}
                >
                  <div className="w-full max-w-sm">
                    <Label htmlFor="ticket-search">Search the queue</Label>
                    <div className="relative mt-2">
                      <Search
                        size={15}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                      />
                      <Input
                        id="ticket-search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="receipt, invoice, Marta"
                        className="pl-9"
                        style={{
                          borderRadius: 0,
                          borderWidth: 3,
                          borderColor: brand.primaryColor,
                          backgroundColor: brand.backgroundColor,
                        }}
                      />
                    </div>
                    <p className="mt-2 text-xs" style={{ color: brand.neutralColor }}>
                      Small typos still match.
                    </p>
                  </div>
                  <p
                    className={MONO_LABEL}
                    style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
                  >
                    {status === "All" ? "All statuses" : status} / {found.rows.length} shown
                    {status === "All" && !query ? " of " + total : ""}
                  </p>
                </div>

                {found.corrections.length > 0 && (
                  <p className="desk-in mt-5 text-sm" style={{ color: brand.neutralColor }}>
                    Typo-tolerant match:{" "}
                    {found.corrections.map((c, i) => (
                      <span key={c.from}>
                        {i > 0 ? ", " : ""}&ldquo;{c.from}&rdquo; matched &ldquo;{c.to}&rdquo;
                      </span>
                    ))}
                    .
                  </p>
                )}

                <div className="mt-5">
                  <DataTable
                    columns={QUEUE_COLUMNS}
                    rows={visible}
                    pageSize={8}
                    state={
                      listState === "loading" ? "loading" : visible.length === 0 ? "empty" : "ready"
                    }
                    emptyText={
                      query
                        ? "Nothing matched “" +
                          query +
                          "”, even allowing for typos. Try a ticket number or a requester name."
                        : "No tickets with status " + status + " right now."
                    }
                    onRowClick={() => navigate("ticket-detail")}
                  />
                </div>

                {listState === "ready" && visible.length > 0 && (
                  <p
                    className="mt-4 text-xs"
                    style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
                  >
                    Most recently updated first. Showing {visible.length} of {total} tickets.
                  </p>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
