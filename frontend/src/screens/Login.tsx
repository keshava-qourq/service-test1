// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

const { Check } = Icons;

const PRODUCT = "Service-test1";
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

// Single-company help desk: the people already on the account.
const ACCOUNTS = [
  { email: "rena.okafor@northgate.co", role: "end-user", plan: "Free", is_active: true },
  { email: "sofia.marchetti@northgate.co", role: "agent", plan: "Free", is_active: true },
  { email: "priya.raman@northgate.co", role: "admin", plan: "Pro", is_active: true },
  { email: "tom.brennan@northgate.co", role: "end-user", plan: "Free", is_active: false },
];

const MIN_PASSWORD = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Screen() {
  const navigate = useNavigate();
  const [mode, setMode] = React.useState("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState({});
  const [formError, setFormError] = React.useState("");
  const [focused, setFocused] = React.useState("");
  const [account, setAccount] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);

  const thick = `3px solid ${brand.primaryColor}`;
  const hard = `8px 8px 0 ${brand.primaryColor}`;
  const field = {
    border: thick,
    borderRadius: brand.radius,
    height: 48,
    backgroundColor: "transparent",
    fontFamily: MONO,
  };
  const focusRing = { outlineColor: brand.accentColor };

  const signingIn = mode === "signin";
  const heading = signingIn ? "Sign in" : "Create account";

  function switchMode(next) {
    setMode(next);
    setFieldErrors({});
    setFormError("");
  }

  async function submit(e) {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    const errors = {};

    if (!value) errors.email = "Enter the email address on your help desk account.";
    else if (!EMAIL_PATTERN.test(value))
      errors.email = "That is not a complete email address. Try the form name@northgate.co.";

    if (!password)
      errors.password = signingIn
        ? "Enter your password."
        : `Choose a password of ${MIN_PASSWORD} characters or more.`;
    else if (!signingIn && password.length < MIN_PASSWORD)
      errors.password = `Too short. Use ${MIN_PASSWORD} characters or more.`;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormError("");
      return;
    }

    if (!signingIn) {
      setSubmitting(true);
      setFormError("");
      const { data, error, response } = await api.POST("/auth/signup", {
        body: { email: value, password },
      });
      setSubmitting(false);
      if (error || !data) {
        setFormError(
          response.status === 409
            ? "That email is already registered. Sign in instead, or use another address."
            : "Something went wrong creating your account. Try again.",
        );
        return;
      }
      setSessionToken(data.token);
      setAccount({
        email: data.user.email,
        role: data.user.role,
        plan: data.user.plan,
        fresh: true,
      });
      return;
    }

    const existing = ACCOUNTS.find((a) => a.email === value);
    if (!existing || password.length < MIN_PASSWORD) {
      setFormError("Email or password is not correct. Check both and try again.");
      return;
    }
    if (!existing.is_active) {
      setFormError(
        "This account has been deactivated. An admin at Northgate can switch it back on.",
      );
      return;
    }

    setFormError("");
    setAccount(existing);
  }

  const landing =
    account && account.role === "admin"
      ? { route: "admin", label: "Open the admin console" }
      : { route: "dashboard", label: "Open your dashboard" };

  return (
    <div
      className="flex min-h-screen flex-col px-12 py-8"
      style={{ color: brand.primaryColor, fontFamily: brand.fontBody }}
    >
      <style>{`
        @keyframes sd-raise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .sd-raise { animation: sd-raise 160ms ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          .sd-raise { animation: none; }
          .sd-press { transition: none !important; }
        }
      `}</style>

      <header
        className="flex items-center justify-between pb-4"
        style={{ borderBottom: thick, fontFamily: MONO }}
      >
        <p className="text-sm font-bold uppercase tracking-[0.25em]">{PRODUCT}</p>
        <p className="text-xs uppercase">Help desk access / End-user, agent, admin</p>
      </header>

      <div className="grid flex-1 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-center gap-14 py-10">
        <h1
          className="text-[120px] font-bold leading-[0.85] tracking-tight"
          style={{ fontFamily: brand.fontHeading }}
        >
          {heading}
          <span style={{ color: brand.accentColor }}>.</span>
        </h1>

        <main
          className="p-8"
          style={{
            border: thick,
            boxShadow: hard,
            borderRadius: brand.radius,
            backgroundColor: brand.backgroundColor,
          }}
        >
          {account ? (
            <div className="sd-raise space-y-6">
              <p
                role="status"
                className="text-2xl font-bold leading-tight"
                style={{ fontFamily: brand.fontHeading }}
              >
                {account.fresh ? "Account created. You are signed in." : "Signed in. Welcome back."}
              </p>
              <dl
                className="space-y-2 text-xs uppercase tracking-[0.12em]"
                style={{ fontFamily: MONO, fontVariantNumeric: "tabular-nums" }}
              >
                <div
                  className="flex justify-between gap-4"
                  style={{ borderBottom: `1px dashed ${brand.neutralColor}` }}
                >
                  <dt className="pb-2">Email</dt>
                  <dd className="pb-2 font-bold normal-case tracking-normal">{account.email}</dd>
                </div>
                <div
                  className="flex justify-between gap-4"
                  style={{ borderBottom: `1px dashed ${brand.neutralColor}` }}
                >
                  <dt className="pb-2">Role</dt>
                  <dd className="pb-2 font-bold">{account.role}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>Plan</dt>
                  <dd className="font-bold">{account.plan}</dd>
                </div>
              </dl>
              <p
                className="text-xs leading-5"
                style={{ fontFamily: MONO, color: brand.neutralColor }}
              >
                You will see the pages your role allows. Anything outside it stays closed.
              </p>
              <button
                type="button"
                onClick={() => navigate(landing.route)}
                className="sd-press h-14 w-full text-sm font-bold uppercase tracking-[0.25em] transition-transform active:translate-x-1 active:translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{
                  backgroundColor: brand.primaryColor,
                  color: brand.backgroundColor,
                  border: thick,
                  borderRadius: brand.radius,
                  boxShadow: `4px 4px 0 ${brand.accentColor}`,
                  fontFamily: MONO,
                  ...focusRing,
                }}
              >
                {landing.label}
              </button>
            </div>
          ) : (
            <form className="space-y-6" noValidate onSubmit={submit}>
              {formError ? (
                <div
                  role="alert"
                  className="sd-raise flex items-start gap-3 p-3 text-xs leading-5"
                  style={{
                    backgroundColor: brand.primaryColor,
                    color: brand.backgroundColor,
                    border: thick,
                    borderRadius: brand.radius,
                    fontFamily: MONO,
                  }}
                >
                  <Icons.AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {formError}
                    {!signingIn && formError.indexOf("already registered") === 0 ? null : null}
                  </span>
                </div>
              ) : null}

              <div className="space-y-2">
                <label
                  htmlFor="ed-email"
                  className="block text-xs font-bold uppercase tracking-[0.2em]"
                  style={{ fontFamily: MONO }}
                >
                  01 / Email
                </label>
                <input
                  id="ed-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocused("email")}
                  onBlur={() => setFocused("")}
                  aria-invalid={fieldErrors.email ? "true" : undefined}
                  aria-describedby={fieldErrors.email ? "ed-email-error" : undefined}
                  className="w-full px-3 text-sm outline-none transition-shadow duration-150"
                  style={{
                    ...field,
                    boxShadow: focused === "email" ? `4px 4px 0 ${brand.accentColor}` : "none",
                  }}
                />
                {fieldErrors.email ? (
                  <p
                    id="ed-email-error"
                    className="flex items-start gap-2 text-xs leading-5"
                    style={{ fontFamily: MONO }}
                  >
                    <Icons.AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.email}</span>
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="ed-password"
                  className="block text-xs font-bold uppercase tracking-[0.2em]"
                  style={{ fontFamily: MONO }}
                >
                  02 / Password
                </label>
                {!signingIn ? (
                  <p
                    id="ed-password-hint"
                    className="text-xs leading-5"
                    style={{ fontFamily: MONO, color: brand.neutralColor }}
                  >
                    {MIN_PASSWORD} characters or more. Stored hashed, never in plain text.
                  </p>
                ) : null}
                <input
                  id="ed-password"
                  type="password"
                  autoComplete={signingIn ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocused("password")}
                  onBlur={() => setFocused("")}
                  aria-invalid={fieldErrors.password ? "true" : undefined}
                  aria-describedby={
                    [
                      fieldErrors.password ? "ed-password-error" : null,
                      !signingIn ? "ed-password-hint" : null,
                    ]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  className="w-full px-3 text-sm outline-none transition-shadow duration-150"
                  style={{
                    ...field,
                    boxShadow: focused === "password" ? `4px 4px 0 ${brand.accentColor}` : "none",
                  }}
                />
                {fieldErrors.password ? (
                  <p
                    id="ed-password-error"
                    className="flex items-start gap-2 text-xs leading-5"
                    style={{ fontFamily: MONO }}
                  >
                    <Icons.AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.password}</span>
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="sd-press h-14 w-full text-sm font-bold uppercase tracking-[0.25em] transition-transform active:translate-x-1 active:translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60"
                style={{
                  backgroundColor: brand.primaryColor,
                  color: brand.backgroundColor,
                  border: thick,
                  borderRadius: brand.radius,
                  boxShadow: `4px 4px 0 ${brand.accentColor}`,
                  fontFamily: MONO,
                  ...focusRing,
                }}
              >
                {signingIn ? "Sign in" : submitting ? "Creating account..." : "Create account"}
              </button>
            </form>
          )}

          {account ? (
            <p className="mt-6 text-xs uppercase" style={{ fontFamily: MONO }}>
              Not you?{" "}
              <button
                type="button"
                onClick={() => {
                  setAccount(null);
                  setPassword("");
                  setMode("signin");
                }}
                className="font-bold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={focusRing}
              >
                Sign in as someone else
              </button>
            </p>
          ) : signingIn ? (
            <p className="mt-6 text-xs uppercase" style={{ fontFamily: MONO }}>
              No account?{" "}
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="font-bold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={focusRing}
              >
                Create one to raise tickets
              </button>
            </p>
          ) : (
            <p className="mt-6 text-xs uppercase" style={{ fontFamily: MONO }}>
              Already registered?{" "}
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="font-bold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={focusRing}
              >
                Sign in instead
              </button>
            </p>
          )}
        </main>
      </div>

      <footer
        className="flex justify-between pt-3 text-xs uppercase"
        style={{ borderTop: thick, fontFamily: MONO }}
      >
        <span>{PRODUCT} help desk, Northgate</span>
        <button
          type="button"
          onClick={() => navigate("docs")}
          className="font-bold uppercase underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          style={focusRing}
        >
          Setup and usage docs
        </button>
      </footer>
    </div>
  );
}
