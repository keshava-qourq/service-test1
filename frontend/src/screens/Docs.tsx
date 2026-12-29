// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataTable } from "@/blocks";

const { Button, Select, Switch, Badge, Table, THead, TBody, TR, TH, TD, Tabs } = UI;

const {
  Search,
  Check,
  X,
  ChevronRight,
  ChevronDown,
  Users,
  Download,
  Upload,
  ArrowRight,
  AlertCircle,
} = Icons;

// Documentation (route: docs) - setup, everyday usage and the REST API reference.
// Serves US-026, US-027, US-028, US-029.

const BUILD = { version: "0.4.2", date: "29 December 2026", commit: "a1f9c3e" };

const SERVICES = [
  {
    id: "pg",
    name: "PostgreSQL 16 + pgvector 0.7",
    use: "Users, tickets, messages, attachments and document embeddings",
    where: "localhost:5432",
  },
  {
    id: "redis",
    name: "Redis 7.2",
    use: "Document ingestion queue and the cached dashboard counts",
    where: "localhost:6379",
  },
  {
    id: "meili",
    name: "Meilisearch 1.9",
    use: "Typo-tolerant ticket search, scoped per requester",
    where: "localhost:7700",
  },
  {
    id: "s3",
    name: "Amazon S3",
    use: "Ticket attachments and uploaded help documents",
    where: "bucket helpdesk-docs-eu-west-1",
  },
  {
    id: "embed",
    name: "bge-small-en-v1.5, self-hosted",
    use: "Embeddings for document chunks, no external embedding API",
    where: "localhost:8080",
  },
];

const ENV_LINES = [
  ["DATABASE_URL", "postgresql://helpdesk:<database-password>@localhost:5432/helpdesk"],
  ["REDIS_URL", "redis://localhost:6379/0"],
  ["MEILI_HOST", "http://localhost:7700"],
  ["MEILI_MASTER_KEY", "<meilisearch-master-key>"],
  ["AWS_ACCESS_KEY_ID", "<aws-access-key-id>"],
  ["AWS_SECRET_ACCESS_KEY", "<aws-secret-access-key>"],
  ["AWS_S3_BUCKET", "helpdesk-docs-eu-west-1"],
  ["ANTHROPIC_API_KEY", "<your-anthropic-api-key>"],
  ["SENDGRID_API_KEY", "<your-sendgrid-api-key>"],
  ["STRIPE_SECRET_KEY", "<your-stripe-test-secret-key>"],
  ["STRIPE_WEBHOOK_SECRET", "<your-stripe-webhook-signing-secret>"],
  ["EMBEDDING_MODEL_URL", "http://localhost:8080/embed"],
  ["SESSION_LIFETIME_MINUTES", "120"],
];

const STEPS = [
  { cmd: "npm install", text: "Install the application dependencies. Node 20 or newer." },
  {
    cmd: "docker compose up -d postgres redis meilisearch embeddings",
    text: "Start the five services above. The embeddings container downloads the model on first run.",
  },
  {
    cmd: "cp .env.example .env.local",
    text: "Copy the environment file and replace every angle-bracket placeholder with a real credential. Keep .env.local out of version control.",
  },
  {
    cmd: "npm run db:migrate",
    text: "Create the schema and enable the pgvector extension on the helpdesk database.",
  },
  {
    cmd: "npm run dev",
    text: "Start the app on localhost:3000, sign up, and you are logged in as an end-user on the Free plan. Promote that first account to admin from the admin console.",
  },
];

const USAGE = [
  {
    id: "raise",
    title: "Raise and track a ticket",
    who: "End-user",
    route: "dashboard",
    cta: "Open tickets",
    body: "Choose New ticket and fill in the subject and description. Both must be filled in or the ticket is not created and the field tells you so. A new ticket is Open, carries your name as requester and sits at the top of your list, most recently updated first. Lists page at a fixed size. Search your own tickets by keyword; a small typo still finds the ticket.",
  },
  {
    id: "reply",
    title: "Reply and move a ticket through its statuses",
    who: "Support agent",
    route: "ticket-detail",
    cta: "Open a ticket",
    body: "From the queue, filter by Open, In Progress, Resolved or Closed and open a ticket. A reply is appended to the thread with your name and the time, and SendGrid emails the requester. If SendGrid is unavailable the reply still stands in the thread and the failure is recorded for follow-up. Changing the status also updates the last-updated time; no email is sent for a status change.",
  },
  {
    id: "documents",
    title: "Upload help documents and read their state",
    who: "Admin",
    route: "admin",
    cta: "Open the admin console",
    body: "Upload a PDF or DOCX. Anything else is rejected with the allowed types named. The file goes to S3, the record is created as Processing, and a Redis job extracts the text, splits it into passages and writes embeddings to pgvector. The row then reads Ready. A Failed row shows the parse error and can be retried or removed; removing it deletes the stored file and its embeddings.",
  },
  {
    id: "assistant",
    title: "Ask the assistant a question",
    who: "Pro end-user, agent, admin",
    route: "assistant",
    cta: "Open the assistant",
    body: "The assistant retrieves passages from Ready documents only, passes them to Anthropic and shows the source document and passage beside each answer. When no passage is relevant enough it says it cannot answer from the available documents rather than inventing a source. A Free end-user sees the upgrade prompt instead.",
  },
  {
    id: "billing",
    title: "Upgrade to Pro with Stripe Checkout, test mode",
    who: "Free end-user",
    route: "dashboard",
    cta: "Open billing",
    body: "The plan page shows you are on Free and that Pro unlocks the AI assistant. Upgrade sends you to a Stripe Checkout session in test mode; card details are handled by Stripe and are never stored here. On a confirmed payment your account becomes Pro and the assistant opens. If you cancel, you stay on Free and the page tells you the upgrade did not complete.",
  },
];

const ENDPOINT_COLUMNS = [
  { key: "method", label: "Method" },
  { key: "path", label: "Path" },
  { key: "role", label: "Least role" },
  { key: "summary", label: "What it does" },
];

const ENDPOINTS = [
  {
    id: "e1",
    method: "POST",
    path: "/tickets",
    role: "End-user",
    summary: "Raise a ticket for the authenticated user",
    req: 'POST /tickets\nAuthorization: Bearer <session-token>\n\n{\n  "subject": "Invoice PDF will not download",\n  "description": "The download button returns a 500 on Safari."\n}',
    res: '201 Created\n\n{\n  "id": "TCK-2051",\n  "requester_id": "USR-118",\n  "status": "Open",\n  "created_at": "2026-12-29T09:14:02Z"\n}',
    codes: "201 created, 401 missing or invalid token, 422 empty subject or description",
  },
  {
    id: "e2",
    method: "GET",
    path: "/tickets",
    role: "End-user",
    summary: "List tickets; an end-user sees only their own",
    req: "GET /tickets?status=Open&page=1&page_size=20\nAuthorization: Bearer <session-token>",
    res: '200 OK\n\n{\n  "page": 1,\n  "total": 7,\n  "items": [\n    { "id": "TCK-2051", "subject": "Invoice PDF will not download",\n      "status": "Open", "updated_at": "2026-12-29T09:14:02Z" }\n  ]\n}',
    codes: "200 ok, 401 missing or invalid token. An agent or admin receives every ticket.",
  },
  {
    id: "e3",
    method: "GET",
    path: "/tickets/search",
    role: "End-user",
    summary: "Keyword search with typo tolerance over your tickets",
    req: "GET /tickets/search?q=invioce\nAuthorization: Bearer <session-token>",
    res: '200 OK\n\n{\n  "query": "invioce",\n  "items": [\n    { "id": "TCK-2051", "subject": "Invoice PDF will not download",\n      "status": "Open" }\n  ]\n}',
    codes: "200 ok with an empty items array when nothing matches, 401 missing or invalid token",
  },
  {
    id: "e4",
    method: "GET",
    path: "/tickets/{id}",
    role: "End-user",
    summary: "Read one ticket with its thread and attachments",
    req: "GET /tickets/TCK-2048\nAuthorization: Bearer <session-token>",
    res: '200 OK\n\n{\n  "id": "TCK-2048",\n  "subject": "SSO login loops back to the sign-in page",\n  "status": "In Progress",\n  "messages": [\n    { "id": "MSG-7741", "author": "Hanne Vos", "created_at": "2026-12-27T11:02:00Z" }\n  ],\n  "attachments": [{ "id": "ATT-312", "filename": "console-log.txt" }]\n}',
    codes: "200 ok, 403 when an end-user asks for a ticket they did not raise, 404 unknown id",
  },
  {
    id: "e5",
    method: "POST",
    path: "/tickets/{id}/replies",
    role: "End-user",
    summary: "Append a reply; an agent reply triggers the email",
    req: 'POST /tickets/TCK-2048/replies\nAuthorization: Bearer <session-token>\n\n{ "body": "We shipped a fix for the redirect loop this morning." }',
    res: '201 Created\n\n{\n  "id": "MSG-7742",\n  "author_id": "USR-004",\n  "created_at": "2026-12-29T10:41:19Z",\n  "email_queued": true\n}',
    codes:
      "201 created, 403 no access to the ticket, 422 empty body. A SendGrid failure is logged, the reply is kept.",
  },
  {
    id: "e6",
    method: "PATCH",
    path: "/tickets/{id}/status",
    role: "Agent",
    summary: "Move a ticket to Open, In Progress, Resolved or Closed",
    req: 'PATCH /tickets/TCK-2048/status\nAuthorization: Bearer <session-token>\n\n{ "status": "Resolved" }',
    res: '200 OK\n\n{ "id": "TCK-2048", "status": "Resolved",\n  "updated_at": "2026-12-29T10:44:05Z" }',
    codes: "200 ok, 403 for an end-user, 422 for a status outside the four allowed values",
  },
  {
    id: "e7",
    method: "GET",
    path: "/users",
    role: "Admin",
    summary: "List users with email, role and active status",
    req: "GET /users?page=1\nAuthorization: Bearer <session-token>",
    res: '200 OK\n\n{\n  "items": [\n    { "id": "USR-004", "email": "hanne.vos@northgate.example",\n      "role": "agent", "is_active": true },\n    { "id": "USR-118", "email": "t.okafor@northgate.example",\n      "role": "end-user", "is_active": false }\n  ]\n}',
    codes: "200 ok, 401 missing or invalid token, 403 for an end-user or an agent",
  },
  {
    id: "e8",
    method: "PATCH",
    path: "/users/{id}",
    role: "Admin",
    summary: "Change a role or deactivate an account",
    req: 'PATCH /users/USR-118\nAuthorization: Bearer <session-token>\n\n{ "role": "agent", "is_active": true }',
    res: '200 OK\n\n{ "id": "USR-118", "role": "agent", "is_active": true,\n  "sessions_revoked": 0 }',
    codes: "200 ok, 403 for a non-admin. Deactivating ends that user's sessions at once.",
  },
];

const TABS = [
  { key: "setup", label: "01 Setup" },
  { key: "usage", label: "02 Everyday use" },
  { key: "api", label: "03 REST API" },
];

const SOURCES = [
  { key: "ready", label: "Live" },
  { key: "loading", label: "Rebuilding" },
  { key: "error", label: "Index offline" },
];

export default function Screen() {
  const navigate = useNavigate();
  const [tab, setTab] = React.useState("setup");
  const [copied, setCopied] = React.useState("idle"); // idle | done | blocked
  const [open, setOpen] = React.useState("raise");
  const [source, setSource] = React.useState("ready");
  const [selected, setSelected] = React.useState(null);

  const hard = (offset) => ({
    border: "3px solid " + brand.primaryColor,
    boxShadow: offset + "px " + offset + "px 0 " + brand.primaryColor,
    borderRadius: 0,
  });
  const focus = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2";
  const mono = { fontFamily: brand.fontBody, fontVariantNumeric: "tabular-nums" };

  React.useEffect(() => {
    if (copied !== "done") return;
    const t = setTimeout(() => setCopied("idle"), 2400);
    return () => clearTimeout(t);
  }, [copied]);

  React.useEffect(() => {
    if (!selected) return;
    const onKey = (e) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  const copyEnv = async () => {
    const text = ENV_LINES.map(([k, v]) => k + "=" + v).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied("done");
    } catch (err) {
      setCopied("blocked");
    }
  };

  return (
    <div
      className="min-h-full px-5 py-8 md:px-10 md:py-12"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
      }}
    >
      <style>{`
        @keyframes docsIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        .docs-in { animation: docsIn .22s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .docs-in { animation: none; } }
      `}</style>

      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <div style={{ borderTop: "3px solid " + brand.primaryColor }} />
          <div className="flex flex-wrap items-end justify-between gap-4 pt-4">
            <div>
              <h1
                className="text-[40px] leading-[1.05] md:text-[64px]"
                style={{ fontFamily: brand.fontHeading }}
              >
                Documentation
              </h1>
              <p
                className="mt-3 max-w-[62ch] text-[15px] leading-6"
                style={{ color: brand.neutralColor }}
              >
                How to stand the help desk up, how the people who use it work day to day, and the
                ticket and user endpoints behind both.
              </p>
            </div>
            <p
              className="text-[12px] uppercase tracking-[0.14em]"
              style={{ ...mono, color: brand.neutralColor }}
            >
              Version {BUILD.version}
              <br />
              Built {BUILD.date}
              <br />
              Commit {BUILD.commit}
            </p>
          </div>
        </header>

        <Tabs tabs={TABS} active={tab} onChange={setTab} className="mb-8" />

        {tab === "setup" && (
          <div className="docs-in grid gap-8 lg:grid-cols-[1.15fr_1fr]">
            <section>
              <h2 className="text-[26px] md:text-[30px]" style={{ fontFamily: brand.fontHeading }}>
                Services you must be running
              </h2>
              <div className="mt-4 p-4" style={hard(6)}>
                <Table style={mono} className="text-[13px]">
                  <THead>
                    <TR>
                      <TH>Service</TH>
                      <TH>What it holds</TH>
                      <TH>Address</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {SERVICES.map((s) => (
                      <TR key={s.id}>
                        <TD className="font-semibold">{s.name}</TD>
                        <TD style={{ color: brand.neutralColor }}>{s.use}</TD>
                        <TD>{s.where}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </div>

              <h2
                className="mt-10 text-[26px] md:text-[30px]"
                style={{ fontFamily: brand.fontHeading }}
              >
                Run it once through
              </h2>
              <ol className="mt-4 space-y-5">
                {STEPS.map((s, i) => (
                  <li key={s.cmd} className="flex gap-4">
                    <span
                      aria-hidden="true"
                      className="mt-[2px] shrink-0 text-[13px] font-bold"
                      style={{ ...mono, color: brand.accentColor }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p
                        className="overflow-x-auto whitespace-nowrap px-3 py-2 text-[13px] font-semibold"
                        style={{ ...mono, border: "3px solid " + brand.primaryColor }}
                      >
                        {s.cmd}
                      </p>
                      <p
                        className="mt-2 text-[14px] leading-6"
                        style={{ color: brand.neutralColor }}
                      >
                        {s.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-6 text-[14px] leading-6" style={{ color: brand.neutralColor }}>
                Stuck at the last step?{" "}
                <button
                  type="button"
                  onClick={() => navigate("login")}
                  className={"font-semibold underline underline-offset-4 " + focus}
                  style={{ color: brand.accentColor, outlineColor: brand.accentColor }}
                >
                  Go to sign up
                </button>{" "}
                and create the first account.
              </p>
            </section>

            <section>
              <h2 className="text-[26px] md:text-[30px]" style={{ fontFamily: brand.fontHeading }}>
                Credentials
              </h2>
              <p className="mt-3 text-[14px] leading-6" style={{ color: brand.neutralColor }}>
                Every value in angle brackets is a placeholder. Replace it with the key from that
                provider. Stripe keys must be the test-mode pair.
              </p>
              <div className="mt-4" style={hard(6)}>
                <div
                  className="flex items-center justify-between gap-3 px-4 py-3"
                  style={{ borderBottom: "3px solid " + brand.primaryColor }}
                >
                  <span className="text-[12px] uppercase tracking-[0.14em]" style={mono}>
                    .env.local
                  </span>
                  <span className="text-[12px]" style={{ ...mono, color: brand.neutralColor }}>
                    {ENV_LINES.length} keys
                  </span>
                </div>
                <pre className="overflow-x-auto px-4 py-4 text-[12.5px] leading-[1.7]" style={mono}>
                  {ENV_LINES.map(([k, v]) => (
                    <div key={k}>
                      <span className="font-semibold">{k}=</span>
                      <span
                        style={{
                          color: v.startsWith("<") ? brand.accentColor : brand.neutralColor,
                        }}
                      >
                        {v}
                      </span>
                    </div>
                  ))}
                </pre>
                <div className="px-4 pb-4">
                  <Button
                    onClick={copyEnv}
                    className={"w-full justify-center " + focus}
                    style={{
                      backgroundColor: copied === "done" ? brand.primaryColor : brand.accentColor,
                      color: brand.backgroundColor,
                      borderRadius: 0,
                      outlineColor: brand.primaryColor,
                      minHeight: 48,
                    }}
                  >
                    {copied === "done" ? (
                      <Check size={16} aria-hidden="true" />
                    ) : (
                      <Download size={16} aria-hidden="true" />
                    )}
                    {copied === "done" ? "Copied the 13 keys" : "Copy the env block"}
                  </Button>
                  {copied === "blocked" && (
                    <p
                      className="docs-in mt-3 flex gap-2 px-3 py-2 text-[13px] leading-5"
                      style={{ border: "3px solid " + brand.primaryColor }}
                    >
                      <AlertCircle size={16} className="mt-[2px] shrink-0" aria-hidden="true" />
                      <span>
                        The browser blocked the clipboard on this page. Select the block above and
                        copy it by hand, the text is unchanged.
                      </span>
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-4 text-[13px] leading-6" style={{ color: brand.neutralColor }}>
                The S3 bucket needs put, get and delete for the app user. The embedding model is
                local, so there is no key for it.
              </p>
            </section>
          </div>
        )}

        {tab === "usage" && (
          <div className="docs-in">
            <h2 className="text-[26px] md:text-[30px]" style={{ fontFamily: brand.fontHeading }}>
              Everyday workflows
            </h2>
            <p
              className="mt-3 max-w-[66ch] text-[14px] leading-6"
              style={{ color: brand.neutralColor }}
            >
              Five tasks cover the whole product. Open one to read what the person does and what the
              help desk does back.
            </p>
            <ul className="mt-6 space-y-4">
              {USAGE.map((u) => {
                const isOpen = open === u.id;
                return (
                  <li key={u.id} style={hard(isOpen ? 6 : 0)}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={"panel-" + u.id}
                        onClick={() => setOpen(isOpen ? null : u.id)}
                        className={
                          "flex w-full items-center justify-between gap-4 px-4 py-4 text-left " +
                          focus
                        }
                        style={{ outlineColor: brand.accentColor, minHeight: 56 }}
                      >
                        <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
                          <span
                            className="text-[18px] md:text-[21px]"
                            style={{ fontFamily: brand.fontHeading }}
                          >
                            {u.title}
                          </span>
                          <Badge style={{ borderRadius: 0 }}>{u.who}</Badge>
                        </span>
                        {isOpen ? (
                          <ChevronDown size={18} aria-hidden="true" className="shrink-0" />
                        ) : (
                          <ChevronRight size={18} aria-hidden="true" className="shrink-0" />
                        )}
                      </button>
                    </h3>
                    {isOpen && (
                      <div
                        id={"panel-" + u.id}
                        className="docs-in px-4 pb-5"
                        style={{ borderTop: "3px solid " + brand.primaryColor, paddingTop: 16 }}
                      >
                        <p className="max-w-[70ch] text-[14.5px] leading-7">{u.body}</p>
                        <Button
                          variant="secondary"
                          onClick={() => navigate(u.route)}
                          className={"mt-4 " + focus}
                          style={{
                            borderRadius: 0,
                            border: "3px solid " + brand.primaryColor,
                            backgroundColor: "transparent",
                            color: brand.primaryColor,
                            outlineColor: brand.accentColor,
                            minHeight: 44,
                          }}
                        >
                          {u.cta}
                          <ArrowRight size={16} aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {tab === "api" && (
          <div className="docs-in">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  className="text-[26px] md:text-[30px]"
                  style={{ fontFamily: brand.fontHeading }}
                >
                  Ticket and user endpoints
                </h2>
                <p
                  className="mt-3 max-w-[66ch] text-[14px] leading-6"
                  style={{ color: brand.neutralColor }}
                >
                  Base address{" "}
                  <span className="font-semibold" style={{ color: brand.primaryColor }}>
                    https://api.helpdesk.local/v1
                  </span>
                  . Send the session token as{" "}
                  <span className="font-semibold" style={{ color: brand.primaryColor }}>
                    Authorization: Bearer &lt;session-token&gt;
                  </span>
                  ; the pages and the API sit on different addresses, so no cookie is read.
                  Permissions match the web app exactly.
                </p>
              </div>
              <fieldset className="shrink-0">
                <legend
                  className="mb-2 text-[12px] uppercase tracking-[0.14em]"
                  style={{ ...mono, color: brand.neutralColor }}
                >
                  Reference source
                </legend>
                <div className="flex gap-2">
                  {SOURCES.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      aria-pressed={source === s.key}
                      onClick={() => {
                        setSource(s.key);
                        setSelected(null);
                      }}
                      className={"px-3 py-2 text-[12px] uppercase tracking-[0.1em] " + focus}
                      style={{
                        ...mono,
                        minHeight: 44,
                        border: "3px solid " + brand.primaryColor,
                        outlineColor: brand.accentColor,
                        backgroundColor: source === s.key ? brand.primaryColor : "transparent",
                        color: source === s.key ? brand.backgroundColor : brand.primaryColor,
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            {selected && (
              <section
                className="docs-in mt-6 p-4 md:p-6"
                style={hard(6)}
                aria-label={"Endpoint " + selected.method + " " + selected.path}
              >
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-[18px] md:text-[22px] font-semibold" style={mono}>
                    <span style={{ color: brand.accentColor }}>{selected.method}</span>{" "}
                    {selected.path}
                  </h3>
                  <button
                    type="button"
                    aria-label="Close the endpoint detail"
                    onClick={() => setSelected(null)}
                    className={"shrink-0 p-2 " + focus}
                    style={{
                      border: "3px solid " + brand.primaryColor,
                      outlineColor: brand.accentColor,
                      minHeight: 44,
                      minWidth: 44,
                    }}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-2 text-[14px] leading-6" style={{ color: brand.neutralColor }}>
                  {selected.summary}. Least role: {selected.role}.
                </p>
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  <div>
                    <h4
                      className="text-[12px] uppercase tracking-[0.14em]"
                      style={{ ...mono, color: brand.neutralColor }}
                    >
                      Request
                    </h4>
                    <pre
                      className="mt-2 overflow-x-auto px-3 py-3 text-[12.5px] leading-[1.7]"
                      style={{ ...mono, border: "3px solid " + brand.primaryColor }}
                    >
                      {selected.req}
                    </pre>
                  </div>
                  <div>
                    <h4
                      className="text-[12px] uppercase tracking-[0.14em]"
                      style={{ ...mono, color: brand.neutralColor }}
                    >
                      Response
                    </h4>
                    <pre
                      className="mt-2 overflow-x-auto px-3 py-3 text-[12.5px] leading-[1.7]"
                      style={{ ...mono, border: "3px solid " + brand.primaryColor }}
                    >
                      {selected.res}
                    </pre>
                  </div>
                </div>
                <p className="mt-4 text-[13px] leading-6" style={mono}>
                  Statuses: {selected.codes}
                </p>
              </section>
            )}

            <div className="mt-6 p-3 md:p-4" style={hard(6)}>
              <DataTable
                columns={ENDPOINT_COLUMNS}
                rows={ENDPOINTS}
                searchKeys={["path", "summary", "method"]}
                filterKey="role"
                pageSize={8}
                state={source}
                emptyText="No endpoint matches that. Try a path fragment such as tickets or users."
                onRowClick={(r) => setSelected(r)}
              />
            </div>
            {source === "loading" && (
              <p className="mt-3 text-[13px]" style={{ ...mono, color: brand.neutralColor }}>
                Rebuilding the reference from the running service. The list returns in a moment.
              </p>
            )}
            {source === "error" && (
              <p
                className="mt-3 flex gap-2 px-3 py-2 text-[13px] leading-6"
                style={{ border: "3px solid " + brand.primaryColor }}
              >
                <AlertCircle size={16} className="mt-[3px] shrink-0" aria-hidden="true" />
                <span>
                  The reference service did not answer, so this page is showing nothing rather than
                  something out of date. The endpoints themselves are unaffected. Switch back to
                  Live to retry.
                </span>
              </p>
            )}
            <p className="mt-6 text-[13.5px] leading-6" style={{ color: brand.neutralColor }}>
              A request with no token, an expired token or the wrong role is rejected before any
              data is read: 401 when the caller is not authenticated, 403 when the role is not
              allowed.
            </p>
          </div>
        )}

        <div className="mt-12" style={{ borderTop: "3px solid " + brand.primaryColor }} />
        <p className="pt-4 text-[12.5px]" style={{ ...mono, color: brand.neutralColor }}>
          Found something wrong in these pages? Raise it as a ticket against the component "docs"
          from the{" "}
          <button
            type="button"
            onClick={() => navigate("dashboard")}
            className={"font-semibold underline underline-offset-4 " + focus}
            style={{ color: brand.accentColor, outlineColor: brand.accentColor }}
          >
            tickets screen
          </button>
          .
        </p>
      </div>
    </div>
  );
}
