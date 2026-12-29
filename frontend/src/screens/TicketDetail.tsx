// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

const { Button, Textarea, Label, Select, Switch, Avatar, Empty } = UI;

const { Check, X, FileText, Filter, Download, ArrowLeft, AlertCircle, CheckCircle } = Icons;

const TICKET = {
  id: "TCK-2048",
  subject: "CSV export fails on invoices over 500 rows",
  description:
    "Every invoice export above roughly 500 rows returns an empty file. The spinner runs for about 30 seconds, then the download starts and the file is 0 bytes. Smaller exports work. This affects our month-end billing run on 31 December.",
  requester: "Jonas Weiss",
  email: "jonas.weiss@orbitlogistik.example",
  created: "22 Dec 2026, 09:14",
};

const STATUSES = ["Open", "In Progress", "Resolved", "Closed"];

const ATTACHMENTS = [
  { id: "att-301", filename: "csv-export-error.png", type: "image/png", size: "320 KB" },
  { id: "att-302", filename: "billing-run-log.pdf", type: "application/pdf", size: "486 KB" },
];

const THREAD = [
  {
    id: "m-1",
    kind: "message",
    author: "Mara Olsen",
    role: "Agent",
    when: "22 Dec 2026, 11:02",
    body: "Thanks for the detail, Jonas. I reproduced it with a 640-row export on the staging account: the job times out at 30 seconds and writes an empty file. Raising it with the billing team today.",
    email: "sent",
  },
  {
    id: "e-1",
    kind: "event",
    when: "22 Dec 2026, 11:05",
    text: "Mara Olsen changed the status from Open to In Progress.",
  },
  {
    id: "m-2",
    kind: "message",
    author: "Jonas Weiss",
    role: "End-user",
    when: "22 Dec 2026, 13:40",
    body: "Here is the screen we get once the spinner stops. Our month-end run is on 31 December, so we need the export working before then.",
    attachment: { filename: "csv-export-error.png", size: "320 KB" },
  },
  {
    id: "m-3",
    kind: "message",
    author: "Priya Raghavan",
    role: "Agent",
    when: "23 Dec 2026, 16:25",
    body: "The export now streams in batches of 250 rows on our test build. It goes out with the release on 30 December and I will confirm here once it is live.",
    email: "failed",
  },
  {
    id: "m-4",
    kind: "message",
    author: "Jonas Weiss",
    role: "End-user",
    when: "28 Dec 2026, 09:12",
    body: "Understood. Is there a way to export in two halves until the fix ships? Filtering by date range gave the same timeout.",
  },
  {
    id: "m-5",
    kind: "message",
    author: "Mara Olsen",
    role: "Agent",
    when: "29 Dec 2026, 08:03",
    body: "Filter by customer rather than by date for now, that keeps each export under 500 rows. The fix ships tomorrow morning and I will reply here when it is out.",
    email: "sent",
  },
];

const VIEWERS = [
  { key: "agent", label: "Mara Olsen, support agent" },
  { key: "requester", label: "Jonas Weiss, requester" },
  { key: "other", label: "Lena Fischer, another end-user" },
];

const ALLOWED = ["png", "jpg", "jpeg", "pdf", "docx"];
const MAX_MB = 10;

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

export default function Screen() {
  const navigate = useNavigate();
  const [viewer, setViewer] = React.useState("agent");
  const [status, setStatus] = React.useState("In Progress");
  const [draftStatus, setDraftStatus] = React.useState("In Progress");
  const [confirming, setConfirming] = React.useState(false);
  const [thread, setThread] = React.useState(THREAD);
  const [updated, setUpdated] = React.useState("29 Dec 2026, 08:03");
  const [body, setBody] = React.useState("");
  const [bodyError, setBodyError] = React.useState("");
  const [file, setFile] = React.useState(null);
  const [fileError, setFileError] = React.useState("");
  const [posting, setPosting] = React.useState(false);
  const [notice, setNotice] = React.useState(null);
  const [threadState, setThreadState] = React.useState("ready");
  const [synced, setSynced] = React.useState("08:03");
  const [refreshes, setRefreshes] = React.useState(0);
  const timers = React.useRef([]);
  const confirmRef = React.useRef(null);

  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  React.useEffect(() => {
    if (!confirming) return;
    if (confirmRef.current) confirmRef.current.focus();
    const onKey = (e) => {
      if (e.key === "Escape") setConfirming(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming]);

  const line = brand.primaryColor;
  const panel = {
    border: "3px solid " + line,
    boxShadow: "6px 6px 0 " + line,
    backgroundColor: brand.backgroundColor,
    borderRadius: 0,
  };
  const btn =
    "bs-btn inline-flex items-center justify-center gap-2 px-4 min-h-[44px] text-[11px] uppercase tracking-[0.14em] font-semibold";
  const btnPrimary = {
    backgroundColor: brand.accentColor,
    color: brand.backgroundColor,
    border: "3px solid " + line,
    boxShadow: "4px 4px 0 " + line,
    borderRadius: 0,
  };
  const btnQuiet = {
    backgroundColor: "transparent",
    color: line,
    border: "3px solid " + line,
    boxShadow: "4px 4px 0 " + line,
    borderRadius: 0,
  };
  const label = "text-[11px] uppercase tracking-[0.16em]";
  const field = {
    border: "3px solid " + line,
    borderRadius: 0,
    backgroundColor: brand.backgroundColor,
    color: line,
    minHeight: "44px",
    fontFamily: brand.fontBody,
  };

  const isAgent = viewer === "agent";
  const canSee = viewer !== "other";

  const refresh = () => {
    const n = refreshes + 1;
    setRefreshes(n);
    setThreadState("loading");
    timers.current.push(
      setTimeout(() => {
        if (n === 2) {
          setThreadState("error");
          return;
        }
        setThreadState("ready");
        setSynced("08:0" + (3 + (n % 6)));
      }, 650),
    );
  };

  const pickFile = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) {
      setFile(null);
      return;
    }
    const ext = f.name.split(".").pop().toLowerCase();
    if (ALLOWED.indexOf(ext) === -1) {
      setFile(null);
      e.target.value = "";
      setFileError(
        "That file type is not allowed. Attach a PNG, JPG, PDF or DOCX. Your reply is still here.",
      );
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setFile(null);
      e.target.value = "";
      setFileError(
        "That file is over the " +
          MAX_MB +
          " MB limit. Attach a smaller file, or post the reply without it.",
      );
      return;
    }
    setFileError("");
    setFile({ filename: f.name, size: Math.max(1, Math.round(f.size / 1024)) + " KB" });
  };

  const post = (e) => {
    e.preventDefault();
    if (!body.trim()) {
      setBodyError("Write something before you post. The reply cannot be empty.");
      return;
    }
    setBodyError("");
    setPosting(true);
    timers.current.push(
      setTimeout(() => {
        const me = isAgent
          ? { author: "Mara Olsen", role: "Agent" }
          : { author: "Jonas Weiss", role: "End-user" };
        setThread((t) =>
          t.concat([
            {
              id: "m-" + (t.length + 9),
              kind: "message",
              when: "Just now",
              body: body.trim(),
              attachment: file,
              email: isAgent ? "sent" : null,
              isNew: true,
              ...me,
            },
          ]),
        );
        setUpdated("Just now");
        setBody("");
        setFile(null);
        setPosting(false);
        setNotice(
          isAgent
            ? "Reply posted. Email notice sent to " + TICKET.email + "."
            : "Reply posted on " + TICKET.id + ". An agent will pick it up.",
        );
      }, 700),
    );
  };

  const applyStatus = () => {
    setThread((t) =>
      t.concat([
        {
          id: "e-" + (t.length + 9),
          kind: "event",
          when: "Just now",
          text: "Mara Olsen changed the status from " + status + " to " + draftStatus + ".",
          isNew: true,
        },
      ]),
    );
    setStatus(draftStatus);
    setUpdated("Just now");
    setConfirming(false);
    setNotice("Status is now " + draftStatus + ". No email is sent for a status change.");
  };

  const css =
    ".bs-root .bs-btn{transition:transform 120ms ease,box-shadow 120ms ease}" +
    ".bs-root .bs-btn:hover:not(:disabled){transform:translate(-1px,-1px);box-shadow:6px 6px 0 var(--bs-line)}" +
    ".bs-root .bs-btn:active:not(:disabled){transform:translate(2px,2px);box-shadow:1px 1px 0 var(--bs-line)}" +
    ".bs-root .bs-btn:disabled{opacity:.42;cursor:not-allowed;box-shadow:2px 2px 0 var(--bs-line)}" +
    ".bs-root :is(button,input,select,textarea,a):focus-visible{outline:3px solid var(--bs-accent);outline-offset:3px}" +
    "@keyframes bsIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}" +
    ".bs-root .bs-in{animation:bsIn 220ms ease-out both}" +
    "@media (prefers-reduced-motion:reduce){.bs-root .bs-in{animation:none}.bs-root .bs-btn{transition:none}}";

  const Section = ({ n, title, right, children }) => (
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
        {right}
      </div>
      {children}
    </section>
  );

  return (
    <div
      className="bs-root px-5 py-8 lg:px-10 lg:py-12"
      style={{
        fontFamily: brand.fontBody,
        color: line,
        "--bs-line": line,
        "--bs-accent": brand.accentColor,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <style>{css}</style>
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
          <span>{TICKET.id}</span>
        </nav>

        <header className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className={label} style={{ color: brand.neutralColor }}>
                Ticket {TICKET.id}
              </p>
              <h1
                className="text-4xl leading-[1.05] lg:text-5xl"
                style={{ fontFamily: brand.fontHeading }}
              >
                {TICKET.subject}
              </h1>
            </div>
            <div className="w-full max-w-xs space-y-2">
              <Label htmlFor="viewer" className={label} style={{ color: brand.neutralColor }}>
                Viewing as
              </Label>
              <Select
                id="viewer"
                value={viewer}
                onChange={(e) => setViewer(e.target.value)}
                className="w-full px-3 text-sm"
                style={field}
              >
                {VIEWERS.map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em]"
              style={{ backgroundColor: line, color: brand.backgroundColor }}
            >
              Status: {status}
            </span>
            <span className="text-sm" style={{ color: brand.neutralColor }}>
              Raised by {TICKET.requester}
            </span>
            <span className="text-sm" style={{ color: brand.neutralColor }}>
              Updated {updated}
            </span>
          </div>
        </header>

        {!canSee ? (
          <div className="bs-in p-6 lg:p-8" style={panel} role="region" aria-label="Access denied">
            <div className="flex items-start gap-4">
              <AlertCircle size={22} aria-hidden="true" style={{ color: brand.accentColor }} />
              <div className="space-y-4">
                <h2 className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
                  This ticket is not yours to read
                </h2>
                <p
                  className="max-w-xl text-sm leading-relaxed"
                  style={{ color: brand.neutralColor }}
                >
                  {TICKET.id} was raised by {TICKET.requester}. End-users see only the tickets they
                  raised. Support agents and admins see all of them. If you need this thread, ask an
                  admin to give you the agent role, or raise your own ticket describing the problem.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Button
                    type="button"
                    className={btn}
                    style={btnPrimary}
                    onClick={() => navigate("dashboard")}
                  >
                    Go to my tickets
                  </Button>
                  <Button
                    type="button"
                    className={btn}
                    style={btnQuiet}
                    onClick={() => setViewer("agent")}
                  >
                    Switch to the agent view
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {notice ? (
              <div
                className="bs-in flex items-start justify-between gap-4 px-5 py-4"
                aria-live="polite"
                style={{
                  border: "3px solid " + line,
                  backgroundColor: tint(brand.accentColor, 0.1),
                }}
              >
                <p className="flex items-start gap-3 text-sm">
                  <CheckCircle size={18} aria-hidden="true" style={{ color: brand.accentColor }} />
                  {notice}
                </p>
                <button
                  type="button"
                  aria-label="Dismiss this message"
                  onClick={() => setNotice(null)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ) : null}

            <div className="grid gap-10 lg:grid-cols-3">
              <div className="space-y-10 lg:col-span-2">
                <Section n="01" title="The request">
                  <div className="p-5 lg:p-6" style={panel}>
                    <p className="text-[15px] leading-relaxed">{TICKET.description}</p>
                    <p className={"mt-5 " + label} style={{ color: brand.neutralColor }}>
                      Opened {TICKET.created} by {TICKET.requester}
                    </p>
                    <div className="mt-5 border-t-[3px] pt-4" style={{ borderColor: line }}>
                      <h3 className={label + " mb-3"} style={{ color: brand.neutralColor }}>
                        Attachments ({ATTACHMENTS.length})
                      </h3>
                      <ul className="space-y-2">
                        {ATTACHMENTS.map((a) => (
                          <li
                            key={a.id}
                            className="flex flex-wrap items-center justify-between gap-3 py-1"
                          >
                            <span className="flex items-center gap-3 text-sm">
                              <FileText size={16} aria-hidden="true" />
                              <span>{a.filename}</span>
                              <span style={{ color: brand.neutralColor }}>{a.size}</span>
                            </span>
                            <Button
                              type="button"
                              className={btn + " px-3"}
                              style={btnQuiet}
                              aria-label={"Download " + a.filename}
                            >
                              <Download size={14} aria-hidden="true" />
                              Download
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Section>

                <Section
                  n="02"
                  title="Conversation"
                  right={
                    <div className="flex items-center gap-4">
                      <span className="text-xs" style={{ color: brand.neutralColor }}>
                        Synced {synced}
                      </span>
                      <Button
                        type="button"
                        className={btn + " px-3"}
                        style={btnQuiet}
                        onClick={refresh}
                        disabled={threadState === "loading"}
                      >
                        {threadState === "loading" ? "Loading" : "Refresh"}
                      </Button>
                    </div>
                  }
                >
                  {threadState === "loading" ? (
                    <ul className="space-y-6" aria-label="Loading the thread">
                      {[0, 1, 2].map((i) => (
                        <li key={i} className="flex gap-4 animate-pulse">
                          <div
                            className="h-10 w-10 shrink-0"
                            style={{ backgroundColor: tint(line, 0.16) }}
                          />
                          <div className="flex-1 space-y-2">
                            <div
                              className="h-3 w-40"
                              style={{ backgroundColor: tint(line, 0.16) }}
                            />
                            <div
                              className="h-3 w-full"
                              style={{ backgroundColor: tint(line, 0.1) }}
                            />
                            <div
                              className="h-3 w-4/5"
                              style={{ backgroundColor: tint(line, 0.1) }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : threadState === "error" ? (
                    <div
                      className="bs-in p-5"
                      style={{
                        border: "3px solid " + line,
                        backgroundColor: tint(brand.accentColor, 0.08),
                      }}
                      role="alert"
                    >
                      <p className="flex items-start gap-3 text-sm">
                        <AlertCircle
                          size={18}
                          aria-hidden="true"
                          style={{ color: brand.accentColor }}
                        />
                        The ticket service did not answer in time, so the thread below may be a few
                        minutes old. Nothing you typed was lost.
                      </p>
                      <Button
                        type="button"
                        className={btn + " mt-4"}
                        style={btnQuiet}
                        onClick={refresh}
                      >
                        Try again
                      </Button>
                    </div>
                  ) : thread.length === 0 ? (
                    <Empty
                      title="No replies yet"
                      description={
                        "Nobody has written on " +
                        TICKET.id +
                        " since it was raised. Post the first reply below and " +
                        TICKET.requester +
                        " gets an email."
                      }
                    />
                  ) : (
                    <ol className="space-y-1">
                      {thread.map((item) =>
                        item.kind === "event" ? (
                          <li
                            key={item.id}
                            className={"py-4 pl-14 " + (item.isNew ? "bs-in" : "")}
                            style={{ borderTop: "1px dashed " + tint(line, 0.3) }}
                          >
                            <p className="text-sm" style={{ color: brand.neutralColor }}>
                              {item.text}
                            </p>
                            <p className={label + " mt-1"} style={{ color: brand.neutralColor }}>
                              {item.when}
                            </p>
                          </li>
                        ) : (
                          <li
                            key={item.id}
                            className={"flex gap-4 py-5 " + (item.isNew ? "bs-in" : "")}
                            style={{ borderTop: "1px dashed " + tint(line, 0.3) }}
                          >
                            <Avatar name={item.author} className="shrink-0" />
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-center gap-3">
                                <span className="text-sm font-semibold">{item.author}</span>
                                <span
                                  className="px-2 py-[2px] text-[10px] uppercase tracking-[0.16em]"
                                  style={{
                                    border: "1px solid " + line,
                                    color: item.role === "Agent" ? brand.backgroundColor : line,
                                    backgroundColor: item.role === "Agent" ? line : "transparent",
                                  }}
                                >
                                  {item.role}
                                </span>
                                <span className="text-xs" style={{ color: brand.neutralColor }}>
                                  {item.when}
                                </span>
                              </div>
                              <p className="text-[15px] leading-relaxed">{item.body}</p>
                              {item.attachment ? (
                                <div
                                  className="flex flex-wrap items-center justify-between gap-3 px-3 py-2"
                                  style={{ border: "1px solid " + line }}
                                >
                                  <span className="flex items-center gap-2 text-xs">
                                    <FileText size={14} aria-hidden="true" />
                                    {item.attachment.filename}
                                    <span style={{ color: brand.neutralColor }}>
                                      {item.attachment.size}
                                    </span>
                                  </span>
                                  <Button
                                    type="button"
                                    className={btn + " min-h-[36px] px-3"}
                                    style={btnQuiet}
                                    aria-label={"Download " + item.attachment.filename}
                                  >
                                    <Download size={14} aria-hidden="true" />
                                    Download
                                  </Button>
                                </div>
                              ) : null}
                              {item.email === "sent" ? (
                                <p
                                  className="flex items-center gap-2 text-xs"
                                  style={{ color: brand.neutralColor }}
                                >
                                  <Check size={13} aria-hidden="true" />
                                  Email notice sent to {TICKET.email}
                                </p>
                              ) : item.email === "failed" ? (
                                <p
                                  className="flex items-center gap-2 text-xs"
                                  style={{ color: line }}
                                >
                                  <AlertCircle size={13} aria-hidden="true" />
                                  Email notice failed at SendGrid. The reply is saved and the
                                  failure is logged for retry.
                                </p>
                              ) : null}
                            </div>
                          </li>
                        ),
                      )}
                    </ol>
                  )}
                </Section>

                <Section n="03" title={isAgent ? "Reply to Jonas" : "Add to the thread"}>
                  <form onSubmit={post} className="p-5 lg:p-6" style={panel} noValidate>
                    <div className="space-y-2">
                      <Label
                        htmlFor="reply"
                        className={label}
                        style={{ color: brand.neutralColor }}
                      >
                        Your reply
                      </Label>
                      <p className="text-xs" style={{ color: brand.neutralColor }}>
                        {isAgent
                          ? "Posting sends an email to " +
                            TICKET.email +
                            " with a link back to this ticket."
                          : "Mara Olsen is handling this ticket and will see your reply here."}
                      </p>
                      <Textarea
                        id="reply"
                        rows={5}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        className="w-full p-3 text-[15px]"
                        style={{ ...field, minHeight: "132px" }}
                        aria-invalid={bodyError ? "true" : "false"}
                        aria-describedby={bodyError ? "reply-error" : undefined}
                      />
                      {bodyError ? (
                        <p
                          id="reply-error"
                          className="flex items-center gap-2 text-xs"
                          role="alert"
                        >
                          <AlertCircle size={13} aria-hidden="true" />
                          {bodyError}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-6 space-y-2">
                      <Label
                        htmlFor="reply-file"
                        className={label}
                        style={{ color: brand.neutralColor }}
                      >
                        Attach a file (optional)
                      </Label>
                      <p className="text-xs" style={{ color: brand.neutralColor }}>
                        PNG, JPG, PDF or DOCX, up to {MAX_MB} MB.
                      </p>
                      <input
                        id="reply-file"
                        type="file"
                        onChange={pickFile}
                        className="block w-full px-3 py-[10px] text-xs"
                        style={field}
                        aria-describedby={fileError ? "file-error" : undefined}
                      />
                      {fileError ? (
                        <p id="file-error" className="flex items-start gap-2 text-xs" role="alert">
                          <AlertCircle size={13} aria-hidden="true" />
                          {fileError}
                        </p>
                      ) : null}
                      {file ? (
                        <p className="flex items-center gap-2 text-xs">
                          <Check size={13} aria-hidden="true" />
                          {file.filename} ready to upload, {file.size}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-4">
                      <Button type="submit" className={btn} style={btnPrimary} disabled={posting}>
                        {posting ? "Posting" : "Post reply"}
                      </Button>
                      <Button
                        type="button"
                        className={btn}
                        style={btnQuiet}
                        disabled={(posting && true === false) || (!body && !file)}
                        onClick={() => {
                          setBody("");
                          setFile(null);
                          setFileError("");
                          setBodyError("");
                        }}
                      >
                        Clear
                      </Button>
                    </div>
                  </form>
                </Section>
              </div>

              <aside className="space-y-8">
                <div className="p-5" style={panel}>
                  <h2 className={label + " mb-4"} style={{ color: brand.neutralColor }}>
                    Ticket record
                  </h2>
                  <dl className="space-y-3 text-sm">
                    {[
                      ["Ticket", TICKET.id],
                      ["Requester", TICKET.requester],
                      ["Email", TICKET.email],
                      ["Created", TICKET.created],
                      ["Updated", updated],
                      ["Messages", String(thread.filter((t) => t.kind === "message").length)],
                    ].map(([k, v]) => (
                      <div
                        key={k}
                        className="flex flex-wrap justify-between gap-2 border-b pb-2"
                        style={{ borderColor: tint(line, 0.25) }}
                      >
                        <dt className={label} style={{ color: brand.neutralColor }}>
                          {k}
                        </dt>
                        <dd className="break-all text-right">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="p-5" style={panel}>
                  <h2 className={label + " mb-4"} style={{ color: brand.neutralColor }}>
                    Status
                  </h2>
                  {isAgent ? (
                    <div className="space-y-4">
                      <Label htmlFor="status" className="text-xs">
                        Move this ticket to
                      </Label>
                      <Select
                        id="status"
                        value={draftStatus}
                        onChange={(e) => {
                          setDraftStatus(e.target.value);
                          setConfirming(false);
                        }}
                        className="w-full px-3 text-sm"
                        style={field}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                      <Button
                        type="button"
                        className={btn + " w-full"}
                        style={btnQuiet}
                        disabled={draftStatus === status}
                        onClick={() => setConfirming(true)}
                      >
                        Save status
                      </Button>
                      {draftStatus === status ? (
                        <p className="text-xs" style={{ color: brand.neutralColor }}>
                          The ticket is already {status}. Pick a different status to save.
                        </p>
                      ) : null}
                      {confirming ? (
                        <div
                          className="bs-in p-4"
                          role="alertdialog"
                          aria-labelledby="confirm-title"
                          style={{
                            border: "3px solid " + line,
                            backgroundColor: tint(brand.accentColor, 0.1),
                          }}
                        >
                          <h3 id="confirm-title" className="text-sm font-semibold">
                            Move {TICKET.id} to {draftStatus}?
                          </h3>
                          <p
                            className="mt-2 text-xs leading-relaxed"
                            style={{ color: brand.neutralColor }}
                          >
                            {TICKET.requester} will see the new status on the ticket. No email is
                            sent for a status change, only for replies.
                          </p>
                          <div className="mt-4 flex gap-3">
                            <Button
                              ref={confirmRef}
                              type="button"
                              className={btn + " min-h-[40px] flex-1"}
                              style={btnPrimary}
                              onClick={applyStatus}
                            >
                              Confirm
                            </Button>
                            <Button
                              type="button"
                              className={btn + " min-h-[40px] flex-1"}
                              style={btnQuiet}
                              onClick={() => setConfirming(false)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm">
                        This ticket is <strong>{status}</strong>.
                      </p>
                      <p className="text-xs leading-relaxed" style={{ color: brand.neutralColor }}>
                        Support agents move a ticket through Open, In Progress, Resolved and Closed.
                        Reply in the thread if something has changed at your end.
                      </p>
                    </div>
                  )}
                </div>

                <div className="px-1">
                  <Button
                    type="button"
                    className={btn + " w-full"}
                    style={btnQuiet}
                    onClick={() => navigate("dashboard")}
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    Back to tickets
                  </Button>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
