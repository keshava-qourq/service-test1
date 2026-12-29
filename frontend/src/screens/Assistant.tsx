// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataList } from "@/blocks";

const { Button, Card, Textarea, Label } = UI;

const { Check, X, Users, Settings, FileText, AlertCircle, CheckCircle } = Icons;

const ME = { name: "Mirela Dragoș", email: "mirela.dragos@nordmark.ro", role: "End-user" };

const DOCS = [
  {
    filename: "Refund and billing policy v4.pdf",
    status: "Ready",
    chunks: 41,
    added: "11 Dec 2026",
  },
  { filename: "Account security handbook.docx", status: "Ready", chunks: 28, added: "04 Dec 2026" },
  {
    filename: "Shipping and delivery SLA 2026.pdf",
    status: "Ready",
    chunks: 63,
    added: "22 Nov 2026",
  },
  {
    filename: "Holiday support hours 2027.docx",
    status: "Processing",
    chunks: 0,
    added: "29 Dec 2026",
  },
];

const KB = [
  {
    keys: ["refund", "money back", "duplicate", "charged twice", "billing", "invoice"],
    answer:
      "A duplicate charge is refunded in full and support approves it within two working days. The money reaches the original card five to seven working days after approval, and no returns check is needed.",
    doc: "Refund and billing policy v4.pdf",
    chunk: 12,
    of: 41,
    passage:
      "4.2 Duplicate charges. Where a customer is charged twice for the same order, support approves a full refund of the duplicate line within two working days. No returns check is required. Funds settle to the original card five to seven working days after approval.",
  },
  {
    keys: [
      "password",
      "two-step",
      "two step",
      "2fa",
      "sign in",
      "login",
      "security",
      "authenticator",
    ],
    answer:
      "You turn two-step sign in on yourself: open Settings, then Sign-in security, then Turn on two-step sign in and confirm with a code from your authenticator app. Agents cannot switch it on or off for you.",
    doc: "Account security handbook.docx",
    chunk: 7,
    of: 28,
    passage:
      "3.1 Two-step sign in. Users enable two-step sign in from Settings > Sign-in security. Enrolment requires an authenticator app. Support staff cannot enable or disable two-step sign in on a user's behalf.",
  },
  {
    keys: ["delivery", "shipping", "dispatch", "sla", "monday", "late", "courier"],
    answer:
      "Orders placed before 14:00 CET on a working day are dispatched the same day, with next working day delivery inside Romania. Island and mountain routes add one day.",
    doc: "Shipping and delivery SLA 2026.pdf",
    chunk: 3,
    of: 63,
    passage:
      "SLA 1.1 Dispatch windows. Orders received before 14:00 CET on a working day are dispatched the same day. Next working day delivery applies to addresses in Romania. Island and mountain routes add one working day.",
  },
];

const SUGGESTIONS = [
  "How long does a refund for a duplicate charge take?",
  "How do I turn on two-step sign in?",
  "What is the delivery promise for an order placed at 11:00?",
];

const PRO_ADDS = [
  "Ask the help documents in plain words",
  "Every answer shows the document and passage it came from",
  "The assistant says so when no document covers your question",
];
const FREE_HAS = [
  "Raise and track tickets",
  "Typo-tolerant ticket search",
  "Email when an agent replies",
];

export default function Screen() {
  const navigate = useNavigate();
  const [plan, setPlan] = React.useState("Free");
  const [question, setQuestion] = React.useState("");
  const [fieldError, setFieldError] = React.useState("");
  const [status, setStatus] = React.useState("idle"); // idle | thinking | answered | declined | error
  const [answer, setAnswer] = React.useState(null);
  const [history, setHistory] = React.useState([]);
  const [attempts, setAttempts] = React.useState(0);
  const [checkout, setCheckout] = React.useState("closed"); // closed | opening | open
  const [billingNote, setBillingNote] = React.useState(null);
  const timer = React.useRef(null);
  const dialogRef = React.useRef(null);

  React.useEffect(() => () => clearTimeout(timer.current), []);
  React.useEffect(() => {
    if (checkout === "open" && dialogRef.current) dialogRef.current.focus();
  }, [checkout]);

  const readyDocs = DOCS.filter((d) => d.status === "Ready");
  const edge = {
    border: "3px solid " + brand.primaryColor,
    borderRadius: brand.radius,
    boxShadow: "6px 6px 0 " + brand.primaryColor,
    backgroundColor: "#fffffb",
  };
  const mono = { fontFamily: brand.fontBody, fontVariantNumeric: "tabular-nums" };
  const focusable =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-transform duration-150";

  const runAsk = (text, isRetry) => {
    const q = text.trim();
    if (!q) {
      setFieldError("Type a question first, for example: how long does a refund take?");
      return;
    }
    setFieldError("");
    setStatus("thinking");
    setAnswer(null);
    const n = isRetry ? attempts : attempts + 1;
    if (!isRetry) setAttempts(n);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!isRetry && n === 3) {
        setStatus("error");
        return;
      }
      const hit = KB.find((k) => k.keys.some((key) => q.toLowerCase().includes(key)));
      const record = { id: Date.now(), q, doc: hit ? hit.doc : null, hit };
      setAnswer(hit ? { q, ...hit } : { q });
      setStatus(hit ? "answered" : "declined");
      setHistory((h) => [record, ...h].slice(0, 6));
      setQuestion("");
    }, 850);
  };

  const startCheckout = () => {
    setBillingNote(null);
    setCheckout("opening");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCheckout("open"), 650);
  };
  const finishCheckout = (ok) => {
    setCheckout("closed");
    if (ok) {
      setPlan("Pro");
      setBillingNote({
        ok: true,
        text: "Payment confirmed in test mode. Your account is on Pro and the assistant is open.",
      });
    } else {
      setBillingNote({
        ok: false,
        text: "The upgrade did not complete. You are still on Free and nothing was charged.",
      });
    }
  };

  const Label2 = ({ children }) => (
    <p
      className="mb-2 text-xs uppercase tracking-[0.18em]"
      style={{ ...mono, color: brand.neutralColor }}
    >
      {children}
    </p>
  );

  return (
    <div
      className="min-h-full px-6 py-10 sm:px-10"
      style={{ backgroundColor: brand.backgroundColor, fontFamily: brand.fontBody }}
    >
      <style>{`
        @keyframes bs-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes bs-pulse { 0%,100% { opacity: .35; } 50% { opacity: .8; } }
        .bs-rise { animation: bs-rise .22s ease-out both; }
        .bs-pulse { animation: bs-pulse 1.1s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .bs-rise, .bs-pulse { animation: none !important; } }
      `}</style>

      <div className="mx-auto max-w-5xl">
        <header
          className="flex flex-wrap items-end justify-between gap-6 border-b-4 pb-6"
          style={{ borderColor: brand.primaryColor }}
        >
          <div className="max-w-xl">
            <h1
              className="text-4xl leading-none sm:text-5xl"
              style={{ fontFamily: brand.fontHeading, color: brand.primaryColor }}
            >
              Ask the help documents
            </h1>
            <p className="mt-4 text-sm leading-relaxed" style={{ color: brand.neutralColor }}>
              The assistant reads only the documents an admin has published, and shows the passage
              behind every answer.
            </p>
          </div>
          <div
            className="px-4 py-3"
            style={{ border: "3px solid " + brand.primaryColor, borderRadius: brand.radius }}
          >
            <p
              className="text-xs uppercase tracking-[0.18em]"
              style={{ ...mono, color: brand.neutralColor }}
            >
              {ME.role} / plan
            </p>
            <p
              className="text-2xl"
              style={{ ...mono, color: plan === "Pro" ? brand.accentColor : brand.primaryColor }}
            >
              {plan.toUpperCase()}
            </p>
            <p className="text-xs" style={{ ...mono, color: brand.neutralColor }}>
              {ME.email}
            </p>
          </div>
        </header>

        {billingNote ? (
          <div
            role="status"
            className="bs-rise mt-8 flex items-start gap-3 px-5 py-4"
            style={{
              border: "3px solid " + (billingNote.ok ? brand.accentColor : brand.primaryColor),
              borderRadius: brand.radius,
              backgroundColor: "#fffffb",
            }}
          >
            {billingNote.ok ? (
              <CheckCircle size={18} aria-hidden="true" style={{ color: brand.accentColor }} />
            ) : (
              <AlertCircle size={18} aria-hidden="true" style={{ color: brand.primaryColor }} />
            )}
            <p className="text-sm leading-relaxed" style={{ color: brand.primaryColor }}>
              {billingNote.text}
            </p>
            <button
              type="button"
              aria-label="Dismiss this message"
              onClick={() => setBillingNote(null)}
              className={"ml-auto -mr-1 -mt-1 h-9 w-9 shrink-0 " + focusable}
              style={{ outlineColor: brand.accentColor }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.65fr_1fr]">
          <main className="space-y-8">
            {plan === "Free" ? (
              <section aria-labelledby="gate-h" className="bs-rise p-6 sm:p-8" style={edge}>
                <Label2>01 — Pro feature</Label2>
                <h2
                  id="gate-h"
                  className="text-3xl leading-tight"
                  style={{ fontFamily: brand.fontHeading, color: brand.primaryColor }}
                >
                  The assistant is part of Pro
                </h2>
                <p
                  className="mt-3 max-w-prose text-sm leading-relaxed"
                  style={{ color: brand.neutralColor }}
                >
                  Tickets, replies and search stay on Free. Pro opens the assistant that reads the
                  published help documents and answers with the passage it used.
                </p>

                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  <div>
                    <Label2>On Free now</Label2>
                    <ul className="space-y-2">
                      {FREE_HAS.map((f) => (
                        <li
                          key={f}
                          className="flex gap-2 text-sm"
                          style={{ color: brand.primaryColor }}
                        >
                          <Check size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div
                    className="sm:border-l sm:pl-6"
                    style={{ borderColor: "rgba(10,10,10,0.15)" }}
                  >
                    <Label2>Pro adds</Label2>
                    <ul className="space-y-2">
                      {PRO_ADDS.map((f) => (
                        <li
                          key={f}
                          className="flex gap-2 text-sm"
                          style={{ color: brand.primaryColor }}
                        >
                          <Check
                            size={16}
                            aria-hidden="true"
                            className="mt-0.5 shrink-0"
                            style={{ color: brand.accentColor }}
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div
                  className="mt-8 flex flex-wrap items-center gap-4 border-t-2 pt-6"
                  style={{ borderColor: brand.primaryColor }}
                >
                  <p className="text-2xl" style={{ ...mono, color: brand.primaryColor }}>
                    $12
                    <span className="text-sm" style={{ color: brand.neutralColor }}>
                      {" "}
                      / month
                    </span>
                  </p>
                  <Button
                    onClick={startCheckout}
                    disabled={checkout === "opening"}
                    className={
                      "min-h-[44px] px-5 text-sm uppercase tracking-[0.1em] disabled:opacity-60 " +
                      focusable
                    }
                    style={{
                      ...mono,
                      backgroundColor: brand.accentColor,
                      color: "#ffffff",
                      border: "3px solid " + brand.primaryColor,
                      borderRadius: brand.radius,
                      boxShadow: "4px 4px 0 " + brand.primaryColor,
                      outlineColor: brand.primaryColor,
                    }}
                  >
                    {checkout === "opening" ? "Opening Stripe…" : "Upgrade with Stripe Checkout"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => navigate("docs")}
                    className={
                      "min-h-[44px] px-2 text-sm underline underline-offset-4 " + focusable
                    }
                    style={{ color: brand.primaryColor, outlineColor: brand.accentColor }}
                  >
                    Read what Pro includes
                  </button>
                </div>
                <p className="mt-4 text-xs leading-relaxed" style={{ color: brand.neutralColor }}>
                  Stripe Checkout runs in test mode: no real card is charged and card details never
                  reach this app. Agents and admins already have the assistant as part of their
                  role.
                </p>
              </section>
            ) : (
              <section aria-labelledby="ask-h" className="bs-rise p-6 sm:p-8" style={edge}>
                <Label2>01 — Your question</Label2>
                <h2 id="ask-h" className="sr-only">
                  Ask a question
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAsk(question, false);
                  }}
                >
                  <Label htmlFor="q" className="text-sm" style={{ color: brand.primaryColor }}>
                    Ask in your own words
                  </Label>
                  <p className="mb-2 mt-1 text-xs" style={{ color: brand.neutralColor }}>
                    Searching {readyDocs.length} published documents. Press Ctrl and Enter to send.
                  </p>
                  <Textarea
                    id="q"
                    rows={3}
                    value={question}
                    aria-invalid={fieldError ? "true" : undefined}
                    aria-describedby={fieldError ? "q-err" : undefined}
                    onChange={(e) => {
                      setQuestion(e.target.value);
                      if (fieldError) setFieldError("");
                    }}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") runAsk(question, false);
                    }}
                    className={"w-full p-3 text-sm " + focusable}
                    style={{
                      ...mono,
                      border: "3px solid " + brand.primaryColor,
                      borderRadius: brand.radius,
                      backgroundColor: brand.backgroundColor,
                      color: brand.primaryColor,
                      outlineColor: brand.accentColor,
                    }}
                  />
                  {fieldError ? (
                    <p
                      id="q-err"
                      role="alert"
                      className="mt-2 flex gap-2 text-xs"
                      style={{ color: brand.primaryColor }}
                    >
                      <AlertCircle size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
                      {fieldError}
                    </p>
                  ) : null}
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <Button
                      type="submit"
                      disabled={status === "thinking"}
                      className={
                        "min-h-[44px] px-6 text-sm uppercase tracking-[0.1em] disabled:opacity-60 " +
                        focusable
                      }
                      style={{
                        ...mono,
                        backgroundColor: brand.accentColor,
                        color: "#ffffff",
                        border: "3px solid " + brand.primaryColor,
                        borderRadius: brand.radius,
                        boxShadow: "4px 4px 0 " + brand.primaryColor,
                        outlineColor: brand.primaryColor,
                      }}
                    >
                      {status === "thinking" ? "Asking…" : "Ask the assistant"}
                    </Button>
                    <span className="text-xs" style={{ ...mono, color: brand.neutralColor }}>
                      Questions this session: {history.length}
                    </span>
                  </div>
                </form>

                {status === "idle" && history.length === 0 ? (
                  <div
                    className="mt-6 border-t-2 pt-5"
                    style={{ borderColor: "rgba(10,10,10,0.15)" }}
                  >
                    <Label2>Try one of these</Label2>
                    <ul className="flex flex-wrap gap-2">
                      {SUGGESTIONS.map((s) => (
                        <li key={s}>
                          <button
                            type="button"
                            onClick={() => runAsk(s, false)}
                            className={
                              "min-h-[44px] px-3 py-2 text-left text-xs hover:-translate-y-0.5 " +
                              focusable
                            }
                            style={{
                              ...mono,
                              border: "2px solid " + brand.primaryColor,
                              borderRadius: brand.radius,
                              color: brand.primaryColor,
                              outlineColor: brand.accentColor,
                            }}
                          >
                            {s}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            )}

            {plan === "Pro" && status !== "idle" ? (
              <section
                aria-labelledby="ans-h"
                aria-live="polite"
                className="bs-rise p-6 sm:p-8"
                style={edge}
              >
                <Label2>02 — Answer</Label2>
                <h2 id="ans-h" className="sr-only">
                  Answer
                </h2>

                {status === "thinking" ? (
                  <div>
                    <p className="text-sm" style={{ ...mono, color: brand.neutralColor }}>
                      Retrieving passages from pgvector, then asking Anthropic…
                    </p>
                    <div className="mt-4 space-y-3" aria-hidden="true">
                      <div
                        className="bs-pulse h-4 w-11/12"
                        style={{ backgroundColor: "rgba(10,10,10,0.18)" }}
                      />
                      <div
                        className="bs-pulse h-4 w-10/12"
                        style={{ backgroundColor: "rgba(10,10,10,0.18)" }}
                      />
                      <div
                        className="bs-pulse h-4 w-7/12"
                        style={{ backgroundColor: "rgba(10,10,10,0.18)" }}
                      />
                      <div
                        className="bs-pulse mt-6 h-20 w-full"
                        style={{ backgroundColor: "rgba(10,10,10,0.1)" }}
                      />
                    </div>
                  </div>
                ) : null}

                {status === "answered" && answer ? (
                  <div>
                    <p className="text-xs" style={{ ...mono, color: brand.neutralColor }}>
                      You asked: {answer.q}
                    </p>
                    <p
                      className="mt-4 text-lg leading-relaxed"
                      style={{ fontFamily: brand.fontHeading, color: brand.primaryColor }}
                    >
                      {answer.answer}
                    </p>
                    <div
                      className="mt-6 pl-5"
                      style={{ borderLeft: "6px solid " + brand.accentColor }}
                    >
                      <Label2>03 — Source passage</Label2>
                      <p
                        className="flex flex-wrap items-center gap-2 text-sm"
                        style={{ ...mono, color: brand.primaryColor }}
                      >
                        <FileText size={15} aria-hidden="true" />
                        {answer.doc}
                        <span style={{ color: brand.neutralColor }}>
                          · passage {answer.chunk} of {answer.of}
                        </span>
                      </p>
                      <blockquote
                        className="mt-3 text-sm leading-relaxed"
                        style={{ color: brand.primaryColor }}
                      >
                        “{answer.passage}”
                      </blockquote>
                    </div>
                  </div>
                ) : null}

                {status === "declined" && answer ? (
                  <div>
                    <p className="text-xs" style={{ ...mono, color: brand.neutralColor }}>
                      You asked: {answer.q}
                    </p>
                    <p
                      className="mt-4 text-lg leading-relaxed"
                      style={{ fontFamily: brand.fontHeading, color: brand.primaryColor }}
                    >
                      I cannot answer that from the help documents.
                    </p>
                    <p
                      className="mt-3 max-w-prose text-sm leading-relaxed"
                      style={{ color: brand.neutralColor }}
                    >
                      Nothing in the {readyDocs.length} published documents came close enough to
                      your question, so there is no passage to stand behind an answer. A support
                      agent can take it from here.
                    </p>
                    <Button
                      onClick={() => navigate("dashboard")}
                      className={
                        "mt-5 min-h-[44px] px-5 text-sm uppercase tracking-[0.1em] " + focusable
                      }
                      style={{
                        ...mono,
                        backgroundColor: brand.primaryColor,
                        color: "#fffffb",
                        borderRadius: brand.radius,
                        outlineColor: brand.accentColor,
                      }}
                    >
                      Raise a ticket instead
                    </Button>
                  </div>
                ) : null}

                {status === "error" ? (
                  <div role="alert">
                    <p
                      className="flex items-center gap-2 text-lg"
                      style={{ fontFamily: brand.fontHeading, color: brand.primaryColor }}
                    >
                      <AlertCircle size={18} aria-hidden="true" />
                      Anthropic did not answer in time
                    </p>
                    <p
                      className="mt-3 max-w-prose text-sm leading-relaxed"
                      style={{ color: brand.neutralColor }}
                    >
                      The passages came back from pgvector, but the request to Anthropic timed out
                      after 30 seconds. Your question is still in the box above.
                    </p>
                    <Button
                      onClick={() => runAsk(question, true)}
                      className={
                        "mt-5 min-h-[44px] px-5 text-sm uppercase tracking-[0.1em] " + focusable
                      }
                      style={{
                        ...mono,
                        backgroundColor: brand.primaryColor,
                        color: "#fffffb",
                        borderRadius: brand.radius,
                        outlineColor: brand.accentColor,
                      }}
                    >
                      Ask again
                    </Button>
                  </div>
                ) : null}
              </section>
            ) : null}
          </main>

          <aside className="space-y-8">
            <section
              aria-labelledby="idx-h"
              className="p-5"
              style={{ border: "3px solid " + brand.primaryColor, borderRadius: brand.radius }}
            >
              <h2
                id="idx-h"
                className="text-xl"
                style={{ fontFamily: brand.fontHeading, color: brand.primaryColor }}
              >
                What it reads
              </h2>
              <ul className="mt-4 space-y-3">
                {DOCS.map((d) => (
                  <li
                    key={d.filename}
                    className="border-b pb-3 last:border-b-0 last:pb-0"
                    style={{ borderColor: "rgba(10,10,10,0.15)" }}
                  >
                    <p className="text-sm leading-snug" style={{ color: brand.primaryColor }}>
                      {d.filename}
                    </p>
                    <p
                      className="mt-1 flex flex-wrap items-center gap-2 text-xs"
                      style={{ ...mono, color: brand.neutralColor }}
                    >
                      <span
                        className="px-1.5 py-0.5"
                        style={{
                          border:
                            "1px solid " +
                            (d.status === "Ready" ? brand.accentColor : brand.neutralColor),
                          color: d.status === "Ready" ? brand.accentColor : brand.neutralColor,
                        }}
                      >
                        {d.status === "Ready" ? "✓ Ready" : "◴ Processing"}
                      </span>
                      <span>{d.status === "Ready" ? d.chunks + " passages" : "not used yet"}</span>
                      <span>· {d.added}</span>
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed" style={{ color: brand.neutralColor }}>
                Documents still processing are left out of retrieval until they are Ready.
              </p>
            </section>

            <section aria-labelledby="hist-h">
              <h2
                id="hist-h"
                className="mb-3 text-xl"
                style={{ fontFamily: brand.fontHeading, color: brand.primaryColor }}
              >
                This session
              </h2>
              <DataList
                items={history.map((h) => ({
                  id: h.id,
                  title: h.q,
                  subtitle: h.doc ? h.doc : "No passage was close enough",
                  badge: h.doc ? "Answered" : "No source",
                }))}
                state={history.length ? "ready" : "empty"}
                emptyText={
                  plan === "Pro"
                    ? "Nothing asked yet. Your questions and their sources will be listed here."
                    : "Questions appear here once you are on Pro."
                }
                onItemClick={(item) => {
                  const rec = history.find((h) => h.id === item.id);
                  if (!rec) return;
                  setAnswer(rec.hit ? { q: rec.q, ...rec.hit } : { q: rec.q });
                  setStatus(rec.hit ? "answered" : "declined");
                }}
              />
            </section>
          </aside>
        </div>
      </div>

      {checkout === "open" ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ backgroundColor: "rgba(10,10,10,0.55)" }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="co-h"
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key === "Escape") finishCheckout(false);
            }}
            className="bs-rise w-full max-w-md p-6"
            style={{ ...edge, boxShadow: "10px 10px 0 " + brand.primaryColor }}
          >
            <p
              className="text-xs uppercase tracking-[0.18em]"
              style={{ ...mono, color: brand.neutralColor }}
            >
              Stripe Checkout · test mode
            </p>
            <h2
              id="co-h"
              className="mt-2 text-2xl"
              style={{ fontFamily: brand.fontHeading, color: brand.primaryColor }}
            >
              Help desk Pro, monthly
            </h2>
            <dl
              className="mt-5 space-y-2 border-y-2 py-4 text-sm"
              style={{ ...mono, borderColor: brand.primaryColor, color: brand.primaryColor }}
            >
              <div className="flex justify-between">
                <dt>Subscription</dt>
                <dd>$12.00 / month</dd>
              </div>
              <div className="flex justify-between">
                <dt>Billed to</dt>
                <dd>{ME.email}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Card</dt>
                <dd>&lt;stripe-test-card&gt;</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs leading-relaxed" style={{ color: brand.neutralColor }}>
              This is a test session. No real payment is taken and the help desk never sees or
              stores card details.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                onClick={() => finishCheckout(true)}
                className={"min-h-[44px] px-5 text-sm uppercase tracking-[0.1em] " + focusable}
                style={{
                  ...mono,
                  backgroundColor: brand.accentColor,
                  color: "#ffffff",
                  border: "3px solid " + brand.primaryColor,
                  borderRadius: brand.radius,
                  outlineColor: brand.primaryColor,
                }}
              >
                Complete test payment
              </Button>
              <Button
                onClick={() => finishCheckout(false)}
                className={"min-h-[44px] px-5 text-sm uppercase tracking-[0.1em] " + focusable}
                style={{
                  ...mono,
                  backgroundColor: "transparent",
                  color: brand.primaryColor,
                  border: "3px solid " + brand.primaryColor,
                  borderRadius: brand.radius,
                  outlineColor: brand.accentColor,
                }}
              >
                Cancel payment
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
