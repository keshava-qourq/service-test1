// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataTable, DataForm } from "@/blocks";
import { api } from "@/api/client";

const { Button, Input, Label, Tabs, Empty } = UI;

const { Plus, Search, Check, X, FileText, Clock, Trash, Upload, AlertCircle, CheckCircle } = Icons;

// Dashboard & Tickets -- counts ledger, agent queue / own tickets, typo-tolerant search, raise a ticket.
const USER = {
  name: "Dana Okonkwo",
  email: "dana.okonkwo@northlight.co.uk",
  role: "Support agent",
};
const TODAY = "Tuesday 29 December 2026";

const STATUSES = ["Open", "In Progress", "Resolved", "Closed"];
const QUEUE_COUNTS = { Open: 14, "In Progress": 9, Resolved: 41, Closed: 126 };

const QUEUE_ROWS = [
  {
    id: "TCK-2041",
    subject: "Sign-in loop after password reset",
    requester: "Marta Keane",
    status: "Open",
    updated: "29 Dec 2026, 09:14",
  },
  {
    id: "TCK-2040",
    subject: "Invoice PDF missing from the December statement",
    requester: "Owen Adeyemi",
    status: "In Progress",
    updated: "29 Dec 2026, 08:47",
  },
  {
    id: "TCK-2036",
    subject: "DOCX upload stops at 20 MB",
    requester: "Priya Raman",
    status: "Open",
    updated: "28 Dec 2026, 17:22",
  },
  {
    id: "TCK-2033",
    subject: "Reply email never arrived for ticket 2019",
    requester: "Tomas Berg",
    status: "In Progress",
    updated: "28 Dec 2026, 15:05",
  },
  {
    id: "TCK-2028",
    subject: "Search finds nothing for receipt",
    requester: "Hannah Vogel",
    status: "Open",
    updated: "28 Dec 2026, 11:31",
  },
  {
    id: "TCK-2021",
    subject: "Billing page still shows Free after upgrade",
    requester: "Luis Ferreira",
    status: "Resolved",
    updated: "27 Dec 2026, 16:48",
  },
  {
    id: "TCK-2014",
    subject: "Export ticket history for the December audit",
    requester: "Ayesha Siddiqui",
    status: "Resolved",
    updated: "24 Dec 2026, 10:09",
  },
  {
    id: "TCK-2007",
    subject: "Two-factor code expires before it arrives",
    requester: "Jonas Wirth",
    status: "Closed",
    updated: "23 Dec 2026, 14:55",
  },
];

const MY_ROWS = [
  {
    id: "TCK-1996",
    subject: "Laptop keyboard replacement for the Berlin desk",
    status: "Open",
    files: "1",
    updated: "27 Dec 2026, 09:02",
  },
  {
    id: "TCK-1988",
    subject: "VPN drops on the fourth floor after 18:00",
    status: "In Progress",
    files: "0",
    updated: "22 Dec 2026, 18:40",
  },
  {
    id: "TCK-1974",
    subject: "Access to the billing dashboard",
    status: "Closed",
    files: "2",
    updated: "15 Dec 2026, 11:17",
  },
];

const QUEUE_COLUMNS = [
  { key: "id", label: "Ticket" },
  { key: "subject", label: "Subject" },
  { key: "requester", label: "Requester" },
  { key: "status", label: "Status" },
  { key: "updated", label: "Last updated" },
];
const MY_COLUMNS = [
  { key: "id", label: "Ticket" },
  { key: "subject", label: "Subject" },
  { key: "status", label: "Status" },
  { key: "files", label: "Files" },
  { key: "updated", label: "Last updated" },
];

const FILE_POOL = [
  { filename: "sso-redirect-loop.png", size: "412 KB", ok: true },
  { filename: "december-statement.pdf", size: "1.8 MB", ok: true },
  {
    filename: "screen-capture.mov",
    size: "48.2 MB",
    ok: false,
    reason:
      "screen-capture.mov was not attached. Attach PNG, JPG, PDF or DOCX up to 10 MB. Your ticket can still be sent without it.",
  },
  { filename: "network-log-nov.docx", size: "96 KB", ok: true },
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
  const [state, setState] = React.useState("ready"); // ready | loading | error | first
  const [status, setStatus] = React.useState("All");
  const [query, setQuery] = React.useState("");
  const [formOpen, setFormOpen] = React.useState(false);
  const [attachments, setAttachments] = React.useState([]);
  const [attachError, setAttachError] = React.useState("");
  const [pool, setPool] = React.useState(0);
  const [mine, setMine] = React.useState(MY_ROWS);
  const [queue, setQueue] = React.useState(QUEUE_ROWS);
  const [flash, setFlash] = React.useState("");
  const [fresh, setFresh] = React.useState(false);
  const [confirmOut, setConfirmOut] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");

  const isMine = tab === "mine";
  const firstUse = state === "first" && isMine;
  const baseRows = isMine ? (firstUse ? [] : mine) : queue;
  const byStatus = status === "All" ? baseRows : baseRows.filter((r) => r.status === status);
  const found = searchRows(byStatus, query);
  const visible = found.rows.slice(0, 8);

  const counts = isMine
    ? STATUSES.reduce((acc, s) => {
        acc[s] = (firstUse ? [] : mine).filter((r) => r.status === s).length;
        return acc;
      }, {})
    : QUEUE_COUNTS;
  const total = STATUSES.reduce((n, s) => n + counts[s], 0);

  function switchTab(key) {
    setTab(key);
    setStatus("All");
    setQuery("");
  }

  function addFile() {
    const f = FILE_POOL[pool % FILE_POOL.length];
    setPool(pool + 1);
    if (!f.ok) {
      setAttachError(f.reason);
      return;
    }
    setAttachError("");
    setAttachments((a) => (a.some((x) => x.filename === f.filename) ? a : a.concat([f])));
  }

  async function createTicket(values) {
    setSubmitError("");
    const { data, error } = await api.POST("/tickets", {
      body: { subject: values.subject, description: values.description },
    });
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
    setMine([row].concat(mine));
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
    setState("ready");
    setTab("mine");
    setStatus("All");
    setQuery("");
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
                      key={f.filename}
                      className="desk-in flex items-center justify-between gap-4 py-3 text-sm"
                    >
                      <span className="flex items-center gap-2">
                        <FileText size={15} aria-hidden="true" />
                        {f.filename}
                      </span>
                      <span className="flex items-center gap-4">
                        <span
                          style={{ fontVariantNumeric: "tabular-nums", color: brand.neutralColor }}
                        >
                          {f.size}
                        </span>
                        <button
                          type="button"
                          aria-label={"Remove " + f.filename}
                          onClick={() =>
                            setAttachments(attachments.filter((x) => x.filename !== f.filename))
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
              <Button
                variant="secondary"
                className="mt-4"
                onClick={addFile}
                style={{ borderRadius: 0 }}
              >
                <Upload size={15} aria-hidden="true" /> Attach a file
              </Button>
            </div>
          </section>
        )}

        {/* Counts ledger */}
        <section className="mt-10" aria-labelledby="counts-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="counts-heading" className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
              {isMine ? "My tickets by status" : "All tickets by status"}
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

          {state === "loading" ? (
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
          ) : state === "error" ? (
            <div className="mt-4 p-6" style={HARD}>
              <h3
                className="flex items-center gap-2 text-lg"
                style={{ fontFamily: brand.fontHeading }}
              >
                <AlertCircle size={18} aria-hidden="true" /> The ticket service did not answer
              </h3>
              <p className="mt-3 max-w-xl text-sm" style={{ color: brand.neutralColor }}>
                The counts cache expired and the request to /dashboard/counts timed out after 10
                seconds. Your search text and filter are kept.
              </p>
              <Button
                className="mt-5"
                onClick={() => setState("ready")}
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

        {/* List */}
        {state !== "error" && (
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
              <div
                className="flex flex-wrap items-end justify-between gap-4 border-b-[3px] pb-5"
                style={{ borderColor: brand.primaryColor }}
              >
                <div className="w-full max-w-sm">
                  <Label htmlFor="ticket-search">
                    {isMine ? "Search my tickets" : "Search the queue"}
                  </Label>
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
                  {!isMine && status === "All" && !query ? " of " + total : ""}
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
                {firstUse ? (
                  <Empty
                    title="You have not raised a ticket yet"
                    description="When something breaks, write it down here. An agent picks it up from the queue and you get an email when they reply."
                    action={
                      <Button
                        onClick={() => {
                          setState("ready");
                          setFormOpen(true);
                        }}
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
                  <DataTable
                    columns={isMine ? MY_COLUMNS : QUEUE_COLUMNS}
                    rows={visible}
                    pageSize={8}
                    state={
                      state === "loading" ? "loading" : visible.length === 0 ? "empty" : "ready"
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
                )}
              </div>

              {!isMine && state === "ready" && visible.length > 0 && (
                <p
                  className="mt-4 text-xs"
                  style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
                >
                  Most recently updated first. Showing {visible.length} of {total} tickets.
                </p>
              )}
            </div>
          </section>
        )}

        {/* State preview */}
        <div
          className="mt-10 flex flex-wrap items-center gap-3 border-t-[3px] pt-5 text-xs"
          style={{ borderColor: brand.primaryColor, color: brand.neutralColor }}
        >
          <span className={MONO_LABEL}>Preview state</span>
          {[
            { key: "ready", label: "Ready" },
            { key: "loading", label: "Loading" },
            { key: "error", label: "Service down" },
            { key: "first", label: "First use" },
          ].map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => {
                setState(s.key);
                if (s.key === "first") setTab("mine");
              }}
              aria-pressed={state === s.key}
              className="min-h-[36px] px-3 py-2 transition-colors duration-150 focus:outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2"
              style={{
                border: "3px solid " + brand.primaryColor,
                outlineColor: brand.accentColor,
                backgroundColor: state === s.key ? brand.primaryColor : "transparent",
                color: state === s.key ? brand.backgroundColor : brand.primaryColor,
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
