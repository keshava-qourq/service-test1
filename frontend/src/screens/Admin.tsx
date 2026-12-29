// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const {
  Button,
  Input,
  Label,
  Select,
  Badge,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Avatar,
  Tabs,
  Empty,
} = UI;

const { Check, X, Users, FileText, Clock, Trash, Upload, AlertCircle, CheckCircle } = Icons;

const ORG = "Kestrel Freight";
const ROLES = ["end-user", "agent", "admin"];

const DOCS = [
  {
    id: "doc_31",
    filename: "Freight claims procedure v4.pdf",
    content_type: "application/pdf",
    status: "Ready",
    passages: 184,
    created_at: "2026-12-22 09:14",
    uploaded_by: "amara.okafor",
    error_message: null,
  },
  {
    id: "doc_34",
    filename: "Driver handbook 2027.docx",
    content_type: "application/vnd.openxmlformats",
    status: "Processing",
    passages: null,
    created_at: "2026-12-29 08:02",
    uploaded_by: "amara.okafor",
    error_message: null,
  },
  {
    id: "doc_29",
    filename: "Dangerous goods checklist.pdf",
    content_type: "application/pdf",
    status: "Ready",
    passages: 96,
    created_at: "2026-12-18 16:40",
    uploaded_by: "amara.okafor",
    error_message: null,
  },
  {
    id: "doc_33",
    filename: "Tariff schedule Q1.docx",
    content_type: "application/vnd.openxmlformats",
    status: "Failed",
    passages: null,
    created_at: "2026-12-27 11:05",
    uploaded_by: "r.devlin",
    error_message: "The file is password protected, so no text could be extracted.",
  },
  {
    id: "doc_22",
    filename: "Warehouse returns policy.pdf",
    content_type: "application/pdf",
    status: "Ready",
    passages: 61,
    created_at: "2026-11-30 13:22",
    uploaded_by: "amara.okafor",
    error_message: null,
  },
];

export default function Screen() {
  const navigate = useNavigate();
  const [tab, setTab] = React.useState("users");
  const [users, setUsers] = React.useState([]);
  const [usersState, setUsersState] = React.useState("loading");
  const [docs, setDocs] = React.useState(DOCS);
  const [q, setQ] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [confirm, setConfirm] = React.useState(null);
  const [notice, setNotice] = React.useState(null);
  const [form, setForm] = React.useState({ filename: "", type: "application/pdf" });
  const [formError, setFormError] = React.useState("");

  const line = brand.neutralColor + "33";
  const panel = {
    border: "3px solid " + brand.primaryColor,
    boxShadow: "6px 6px 0 " + brand.primaryColor,
    borderRadius: brand.radius,
    backgroundColor: brand.backgroundColor,
  };
  const mono = { fontFamily: brand.fontBody, fontVariantNumeric: "tabular-nums" };

  const loadUsers = React.useCallback(() => {
    setUsersState("loading");
    api
      .GET("/users", { params: { query: { page: 1, page_size: 100 } } })
      .then(({ data, error }) => {
        if (error || !data) {
          setUsersState("error");
          return;
        }
        setUsers(data.items);
        setUsersState("ready");
      });
  }, []);

  React.useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  React.useEffect(() => {
    if (!confirm) return;
    const onKey = (e) => {
      if (e.key === "Escape") setConfirm(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirm]);

  React.useEffect(() => {
    if (!docs.some((d) => d.queued)) return;
    const t = setTimeout(() => {
      setDocs((ds) =>
        ds.map((d) =>
          d.queued
            ? { ...d, queued: false, status: "Ready", passages: 73, error_message: null }
            : d,
        ),
      );
    }, 2600);
    return () => clearTimeout(t);
  }, [docs]);

  const shown = users.filter(
    (u) =>
      (roleFilter === "all" || u.role === roleFilter) &&
      u.email.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const count = (s) => docs.filter((d) => d.status === s).length;

  const apply = async () => {
    if (confirm.kind === "role") {
      const { data, error } = await api.PATCH("/users/{user_id}", {
        params: { path: { user_id: confirm.id } },
        body: { role: confirm.role },
      });
      if (error || !data) {
        setNotice(error?.detail ?? "Could not change that role. Try again.");
      } else {
        setUsers((us) => us.map((u) => (u.id === data.id ? data : u)));
        setNotice(
          data.email +
            " is now " +
            data.role +
            ". The new permissions apply on their next request.",
        );
      }
    } else if (confirm.kind === "deactivate") {
      const { data, error } = await api.PATCH("/users/{user_id}", {
        params: { path: { user_id: confirm.id } },
        body: { isActive: false },
      });
      if (error || !data) {
        setNotice(error?.detail ?? "Could not deactivate that account. Try again.");
      } else {
        setUsers((us) => us.map((u) => (u.id === data.id ? data : u)));
        setNotice(
          data.email +
            " is deactivated. Their sessions no longer grant access and they cannot log in.",
        );
      }
    } else if (confirm.kind === "delete") {
      setDocs((ds) => ds.filter((d) => d.id !== confirm.id));
      setNotice(
        confirm.filename + " is deleted. The S3 object and its pgvector embeddings went with it.",
      );
    }
    setConfirm(null);
  };

  const reactivate = async (u) => {
    const { data, error } = await api.PATCH("/users/{user_id}", {
      params: { path: { user_id: u.id } },
      body: { isActive: true },
    });
    if (error || !data) {
      setNotice(error?.detail ?? "Could not reactivate that account. Try again.");
      return;
    }
    setUsers((us) => us.map((x) => (x.id === data.id ? data : x)));
    setNotice(data.email + " can log in again.");
  };

  const retry = (d) => {
    setDocs((ds) =>
      ds.map((x) =>
        x.id === d.id ? { ...x, status: "Processing", queued: true, error_message: null } : x,
      ),
    );
    setNotice(d.filename + " is back on the queue.");
  };

  const submitUpload = (e) => {
    e.preventDefault();
    const name = form.filename.trim();
    if (!name) {
      setFormError("Name the file before uploading, for example Claims procedure v4.pdf.");
      return;
    }
    if (form.type === "other") {
      setFormError(
        "Only PDF and DOCX documents can be uploaded. Nothing was stored, your entry is kept.",
      );
      return;
    }
    const ext = form.type === "application/pdf" ? ".pdf" : ".docx";
    const filename = name.toLowerCase().endsWith(ext) ? name : name + ext;
    setDocs((ds) => [
      {
        id: "doc_" + (35 + ds.length),
        filename,
        content_type: form.type,
        status: "Processing",
        queued: true,
        passages: null,
        created_at: "2026-12-29 09:41",
        uploaded_by: "amara.okafor",
        error_message: null,
        fresh: true,
      },
      ...ds,
    ]);
    setForm({ filename: "", type: "application/pdf" });
    setFormError("");
    setNotice(
      "Stored in S3 and queued. The row turns Ready once embeddings are written to pgvector.",
    );
  };

  const badge = (status) => {
    if (status === "Ready")
      return {
        color: brand.accentColor,
        border: "2px solid " + brand.accentColor,
        backgroundColor: "transparent",
      };
    if (status === "Failed")
      return {
        color: brand.backgroundColor,
        border: "2px solid " + brand.primaryColor,
        backgroundColor: brand.primaryColor,
      };
    return {
      color: brand.primaryColor,
      border: "2px dashed " + brand.neutralColor,
      backgroundColor: "transparent",
    };
  };
  const StatusTag = ({ status }) => (
    <Badge
      style={{ ...badge(status), ...mono, borderRadius: 0, letterSpacing: "0.08em" }}
      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] uppercase"
    >
      {status === "Ready" ? (
        <Check size={12} aria-hidden="true" />
      ) : status === "Failed" ? (
        <AlertCircle size={12} aria-hidden="true" />
      ) : (
        <Clock size={12} aria-hidden="true" />
      )}
      {status}
    </Badge>
  );

  return (
    <div
      className="min-h-full px-6 py-8 md:px-10"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
      }}
    >
      <style>{`
        @keyframes rowIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
        .row-in { animation: rowIn 240ms ease-out both; }
        @media (prefers-reduced-motion: reduce) { .row-in { animation: none; } }
      `}</style>

      <div className="mx-auto max-w-5xl">
        <header className="border-b-[3px] pb-6" style={{ borderColor: brand.primaryColor }}>
          <p
            className="text-[11px] uppercase tracking-[0.22em]"
            style={{ color: brand.neutralColor }}
          >
            {ORG} help desk
          </p>
          <h1
            className="mt-2 text-4xl leading-none md:text-5xl"
            style={{ fontFamily: brand.fontHeading }}
          >
            Admin console
          </h1>
          <p
            className="mt-4 max-w-xl text-sm leading-relaxed"
            style={{ color: brand.neutralColor }}
          >
            Who gets agent or admin access, and which help documents the assistant is allowed to
            read from.
          </p>
        </header>

        <div className="mt-6">
          <Tabs
            tabs={[
              { key: "users", label: "Users and roles" },
              { key: "documents", label: "Help documents" },
            ]}
            active={tab}
            onChange={(k) => {
              setTab(k);
              setConfirm(null);
            }}
          />
        </div>

        {notice ? (
          <div
            role="status"
            className="row-in mt-6 flex items-start justify-between gap-4 p-4"
            style={{
              border: "3px solid " + brand.primaryColor,
              borderLeft: "10px solid " + brand.accentColor,
              borderRadius: brand.radius,
            }}
          >
            <p className="text-sm leading-relaxed">{notice}</p>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss this message"
              className="shrink-0 p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              style={{ outlineColor: brand.accentColor }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {confirm ? (
          <div
            role="alertdialog"
            aria-labelledby="confirm-title"
            className="row-in mt-6 p-5"
            style={panel}
          >
            <h2 id="confirm-title" className="text-xl" style={{ fontFamily: brand.fontHeading }}>
              {confirm.kind === "role"
                ? "Change this role?"
                : confirm.kind === "deactivate"
                  ? "Deactivate this account?"
                  : "Delete this document?"}
            </h2>
            <p
              className="mt-2 max-w-xl text-sm leading-relaxed"
              style={{ color: brand.neutralColor }}
            >
              {confirm.kind === "role"
                ? confirm.email +
                  " moves from " +
                  confirm.from +
                  " to " +
                  confirm.role +
                  ". Their permissions change on the next request."
                : confirm.kind === "deactivate"
                  ? confirm.email +
                    " will be signed out everywhere and blocked from logging in. You can reactivate them later."
                  : confirm.filename +
                    " and its embeddings are removed for good. The assistant stops quoting it."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                autoFocus
                onClick={apply}
                style={{
                  backgroundColor: brand.primaryColor,
                  color: brand.backgroundColor,
                  borderRadius: brand.radius,
                }}
                className="min-h-[44px] px-5"
              >
                {confirm.kind === "role"
                  ? "Change role"
                  : confirm.kind === "deactivate"
                    ? "Deactivate account"
                    : "Delete document"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => setConfirm(null)}
                style={{
                  borderRadius: brand.radius,
                  border: "3px solid " + brand.primaryColor,
                  backgroundColor: "transparent",
                  color: brand.primaryColor,
                }}
                className="min-h-[44px] px-5"
              >
                Keep as is
              </Button>
            </div>
          </div>
        ) : null}

        {tab === "users" ? (
          <section className="mt-8" aria-labelledby="users-heading">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="users-heading"
                  className="text-2xl"
                  style={{ fontFamily: brand.fontHeading }}
                >
                  01 / Users and roles
                </h2>
                <p
                  className="mt-1 text-xs uppercase tracking-[0.14em]"
                  style={{ ...mono, color: brand.neutralColor }}
                >
                  {users.length} accounts, {users.filter((u) => !u.isActive).length} deactivated
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <Label htmlFor="user-search" className="text-[11px] uppercase tracking-[0.14em]">
                    Find by email
                  </Label>
                  <Input
                    id="user-search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="devlin"
                    className="mt-1 min-h-[44px] w-48"
                    style={{
                      borderRadius: brand.radius,
                      border: "3px solid " + brand.primaryColor,
                      backgroundColor: brand.backgroundColor,
                    }}
                  />
                </div>
                <div>
                  <Label htmlFor="role-filter" className="text-[11px] uppercase tracking-[0.14em]">
                    Role
                  </Label>
                  <Select
                    id="role-filter"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="mt-1 min-h-[44px] w-40"
                    style={{
                      borderRadius: brand.radius,
                      border: "3px solid " + brand.primaryColor,
                      backgroundColor: brand.backgroundColor,
                    }}
                    options={[{ value: "all", label: "All roles" }].concat(
                      ROLES.map((r) => ({ value: r, label: r })),
                    )}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto" style={panel}>
              {usersState === "loading" ? (
                <div className="p-8" aria-busy="true">
                  <p className="text-sm" style={{ color: brand.neutralColor }}>
                    Loading accounts…
                  </p>
                </div>
              ) : usersState === "error" ? (
                <div className="p-8">
                  <Empty
                    title="The list did not load"
                    description="Something went wrong fetching the accounts. Try again."
                    action={
                      <Button
                        onClick={loadUsers}
                        style={{
                          backgroundColor: brand.primaryColor,
                          color: brand.backgroundColor,
                          borderRadius: brand.radius,
                        }}
                        className="min-h-[44px] px-5"
                      >
                        Try again
                      </Button>
                    }
                  />
                </div>
              ) : shown.length === 0 ? (
                <div className="p-8">
                  <Empty
                    title="No account matches that filter"
                    description={
                      'Nothing for "' +
                      q +
                      '" in the ' +
                      (roleFilter === "all" ? "full list" : roleFilter + " role") +
                      ". Clear the filter to see all accounts."
                    }
                    action={
                      <Button
                        onClick={() => {
                          setQ("");
                          setRoleFilter("all");
                        }}
                        style={{
                          backgroundColor: brand.primaryColor,
                          color: brand.backgroundColor,
                          borderRadius: brand.radius,
                        }}
                        className="min-h-[44px] px-5"
                      >
                        Clear filter
                      </Button>
                    }
                  />
                </div>
              ) : (
                <Table style={mono} className="w-full text-sm">
                  <THead>
                    <TR style={{ borderBottom: "3px solid " + brand.primaryColor }}>
                      <TH className="text-left text-[11px] uppercase tracking-[0.14em]">Account</TH>
                      <TH className="text-left text-[11px] uppercase tracking-[0.14em]">Role</TH>
                      <TH className="text-left text-[11px] uppercase tracking-[0.14em]">Status</TH>
                      <TH className="text-right text-[11px] uppercase tracking-[0.14em]">Access</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {shown.map((u) => (
                      <TR key={u.id} style={{ borderBottom: "1px solid " + line }}>
                        <TD className="py-4">
                          <span className="flex items-center gap-3">
                            <Avatar name={u.email} />
                            <span className="block">{u.email}</span>
                          </span>
                        </TD>
                        <TD>
                          <Select
                            aria-label={"Role for " + u.email}
                            value={u.role}
                            onChange={(e) =>
                              setConfirm({
                                kind: "role",
                                id: u.id,
                                email: u.email,
                                from: u.role,
                                role: e.target.value,
                              })
                            }
                            options={ROLES.map((r) => ({ value: r, label: r }))}
                            className="min-h-[44px] w-36"
                            style={{
                              borderRadius: brand.radius,
                              border: "2px solid " + brand.primaryColor,
                              backgroundColor: brand.backgroundColor,
                            }}
                          />
                        </TD>
                        <TD>
                          <span
                            className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.08em]"
                            style={{ color: u.isActive ? brand.primaryColor : brand.neutralColor }}
                          >
                            {u.isActive ? (
                              <CheckCircle size={13} aria-hidden="true" />
                            ) : (
                              <X size={13} aria-hidden="true" />
                            )}
                            {u.isActive ? "Active" : "Deactivated"}
                          </span>
                        </TD>
                        <TD className="text-right">
                          <Button
                            variant="ghost"
                            onClick={() =>
                              u.isActive
                                ? setConfirm({ kind: "deactivate", id: u.id, email: u.email })
                                : reactivate(u)
                            }
                            className="min-h-[44px] px-3 text-xs uppercase tracking-[0.12em] underline"
                            style={{ color: brand.primaryColor, borderRadius: brand.radius }}
                          >
                            {u.isActive ? "Deactivate" : "Reactivate"}
                          </Button>
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )}
            </div>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: brand.neutralColor }}>
              Only admins can change a role or deactivate an account. Agents see the ticket queue,
              never this page.
            </p>
          </section>
        ) : null}

        {tab === "documents" ? (
          <section className="mt-8" aria-labelledby="docs-heading">
            <h2 id="docs-heading" className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
              02 / Help documents
            </h2>
            <p
              className="mt-1 text-xs uppercase tracking-[0.14em]"
              style={{ ...mono, color: brand.neutralColor }}
            >
              Ready {count("Ready")} / Processing {count("Processing")} / Failed {count("Failed")}
            </p>

            <form onSubmit={submitUpload} className="mt-6 p-6" style={panel} noValidate>
              <h3 className="text-lg" style={{ fontFamily: brand.fontHeading }}>
                Upload a document
              </h3>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: brand.neutralColor }}>
                PDF or DOCX, up to 25 MB. The file goes to S3, then onto the Redis queue to be
                chunked and embedded.
              </p>
              <div className="mt-5 flex flex-wrap items-end gap-4">
                <div className="grow">
                  <Label htmlFor="doc-name" className="text-[11px] uppercase tracking-[0.14em]">
                    File name
                  </Label>
                  <Input
                    id="doc-name"
                    value={form.filename}
                    onChange={(e) => {
                      setForm({ ...form, filename: e.target.value });
                      setFormError("");
                    }}
                    aria-invalid={formError ? "true" : undefined}
                    aria-describedby={formError ? "doc-error" : undefined}
                    placeholder="Claims procedure v4"
                    className="mt-1 min-h-[44px] w-full"
                    style={{
                      borderRadius: brand.radius,
                      border: "3px solid " + brand.primaryColor,
                      backgroundColor: brand.backgroundColor,
                    }}
                  />
                </div>
                <div>
                  <Label htmlFor="doc-type" className="text-[11px] uppercase tracking-[0.14em]">
                    File type
                  </Label>
                  <Select
                    id="doc-type"
                    value={form.type}
                    onChange={(e) => {
                      setForm({ ...form, type: e.target.value });
                      setFormError("");
                    }}
                    className="mt-1 min-h-[44px] w-56"
                    style={{
                      borderRadius: brand.radius,
                      border: "3px solid " + brand.primaryColor,
                      backgroundColor: brand.backgroundColor,
                    }}
                    options={[
                      { value: "application/pdf", label: "PDF" },
                      { value: "application/vnd.openxmlformats", label: "DOCX" },
                      { value: "other", label: "Something else (XLSX, PNG)" },
                    ]}
                  />
                </div>
                <Button
                  type="submit"
                  className="min-h-[44px] px-6"
                  style={{
                    backgroundColor: brand.accentColor,
                    color: brand.backgroundColor,
                    borderRadius: brand.radius,
                    border: "3px solid " + brand.primaryColor,
                  }}
                >
                  <Upload size={15} aria-hidden="true" /> Upload and queue
                </Button>
              </div>
              {formError ? (
                <p
                  id="doc-error"
                  role="alert"
                  className="row-in mt-3 p-3 text-sm"
                  style={{
                    border: "2px solid " + brand.primaryColor,
                    backgroundColor: brand.primaryColor,
                    color: brand.backgroundColor,
                  }}
                >
                  {formError}
                </p>
              ) : null}
            </form>

            <div className="mt-6" style={panel}>
              {docs.length === 0 ? (
                <div className="p-8">
                  <Empty
                    title="The assistant has nothing to read yet"
                    description="Upload a PDF or DOCX above. Once it is chunked and embedded it turns Ready, and answers can quote it."
                  />
                </div>
              ) : (
                <ul className="divide-y" style={{ borderColor: line }}>
                  {docs.map((d) => (
                    <li
                      key={d.id}
                      className={d.fresh ? "row-in p-5" : "p-5"}
                      style={{ borderColor: line }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-sm">
                            <FileText size={15} aria-hidden="true" />
                            <span className="truncate">{d.filename}</span>
                          </p>
                          <p
                            className="mt-2 text-xs"
                            style={{ ...mono, color: brand.neutralColor }}
                          >
                            {d.created_at} &nbsp;|&nbsp; by {d.uploaded_by} &nbsp;|&nbsp;{" "}
                            {d.status === "Ready"
                              ? d.passages + " passages in pgvector"
                              : d.status === "Processing"
                                ? "waiting on the queue"
                                : "no passages stored"}
                          </p>
                          {d.error_message ? (
                            <p
                              className="mt-2 max-w-md text-xs leading-relaxed"
                              style={{ color: brand.primaryColor }}
                            >
                              {d.error_message} Retry after removing the password, or delete it.
                            </p>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusTag status={d.status} />
                          {d.status === "Failed" ? (
                            <Button
                              variant="secondary"
                              onClick={() => retry(d)}
                              className="min-h-[44px] px-4 text-xs uppercase tracking-[0.12em]"
                              style={{
                                border: "3px solid " + brand.primaryColor,
                                backgroundColor: "transparent",
                                color: brand.primaryColor,
                                borderRadius: brand.radius,
                              }}
                            >
                              Retry
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            onClick={() =>
                              setConfirm({ kind: "delete", id: d.id, filename: d.filename })
                            }
                            aria-label={"Delete " + d.filename}
                            className="min-h-[44px] px-3"
                            style={{ color: brand.primaryColor, borderRadius: brand.radius }}
                          >
                            <Trash size={15} aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: brand.neutralColor }}>
              Only Ready documents are searched when the assistant answers a question. Processing
              and Failed ones are left out.
            </p>
          </section>
        ) : null}

        <div className="mt-10" style={{ borderTop: "1px solid " + line }}>
          <p className="pt-4 text-xs" style={{ color: brand.neutralColor }}>
            Looking for the queue instead?{" "}
            <button
              type="button"
              onClick={() => navigate("dashboard")}
              className="underline focus:outline-none focus-visible:ring-2"
              style={{ color: brand.accentColor }}
            >
              Open the ticket dashboard
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
