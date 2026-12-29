import type { SlotTheme } from "./types";

export const slotTheme: SlotTheme = {
  AuthForm: {
    error: "text-xs text-red-600 font-[family-name:var(--brand-font-body)]",
    field: "flex flex-col gap-2",
    form: "flex flex-col gap-7",
    input:
      "w-full bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] px-4 py-3 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] rounded-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
    label:
      "text-xs uppercase tracking-widest text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    link: "text-xs uppercase tracking-widest text-[var(--brand-accent)] underline underline-offset-4 hover:text-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]",
    notice:
      "mt-6 text-xs leading-relaxed text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    root: "w-full max-w-md mx-auto my-12 bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] shadow-[6px_6px_0_var(--brand-primary)] p-10 font-[family-name:var(--brand-font-body)]",
    sso: "flex flex-col gap-3 pt-7 mt-7 border-t border-dashed border-[var(--brand-border)]",
    ssoButton:
      "w-full px-6 py-3 bg-[var(--brand-surface)] text-[var(--brand-fg)] text-xs uppercase tracking-widest border-[3px] border-[var(--brand-primary)] rounded-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
    submit:
      "w-full px-6 py-4 bg-[var(--brand-primary)] text-[var(--brand-bg)] text-xs uppercase tracking-widest border-[3px] border-[var(--brand-primary)] rounded-none shadow-[6px_6px_0_var(--brand-accent)] hover:bg-[var(--brand-accent)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
    title:
      "text-4xl leading-tight font-[family-name:var(--brand-font-heading)] text-[var(--brand-fg)] pb-5 mb-8 border-b-[3px] border-[var(--brand-primary)]",
  },
  DataForm: {
    actions:
      "flex flex-wrap items-center justify-end gap-4 pt-7 border-t-[3px] border-[var(--brand-primary)]",
    checkbox:
      "h-5 w-5 shrink-0 appearance-none bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] rounded-none checked:bg-[var(--brand-accent)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
    error: "text-xs text-red-600 font-[family-name:var(--brand-font-body)]",
    field: "flex flex-col gap-2",
    input:
      "w-full bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] px-4 py-3 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] rounded-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
    label:
      "text-xs uppercase tracking-widest text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    notice:
      "text-xs leading-relaxed text-[var(--brand-fg-muted)] border-l-[3px] border-[var(--brand-accent)] pl-4 font-[family-name:var(--brand-font-body)]",
    root: "w-full bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] shadow-[6px_6px_0_var(--brand-primary)] p-10 flex flex-col gap-8 font-[family-name:var(--brand-font-body)]",
    select:
      "w-full bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] px-4 py-3 text-sm uppercase tracking-widest text-[var(--brand-fg)] rounded-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
    submit:
      "px-8 py-4 bg-[var(--brand-primary)] text-[var(--brand-bg)] text-xs uppercase tracking-widest border-[3px] border-[var(--brand-primary)] rounded-none shadow-[6px_6px_0_var(--brand-accent)] hover:bg-[var(--brand-accent)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
    textarea:
      "w-full min-h-32 bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] px-4 py-3 text-sm leading-relaxed text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] rounded-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
  },
  DataList: {
    action:
      "px-5 py-2 bg-[var(--brand-surface)] text-[var(--brand-fg)] text-xs uppercase tracking-widest border-[3px] border-[var(--brand-primary)] rounded-none hover:bg-[var(--brand-primary)] hover:text-[var(--brand-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-bg)]",
    badge:
      "inline-flex items-center px-3 py-1 text-xs uppercase tracking-widest border-[3px] border-[var(--brand-primary)] bg-[var(--brand-surface)] text-[var(--brand-fg)] rounded-none",
    empty:
      "py-16 text-center text-xs uppercase tracking-widest text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    error:
      "border-[3px] border-red-600 px-4 py-3 text-sm text-red-600 font-[family-name:var(--brand-font-body)]",
    image:
      "h-16 w-16 shrink-0 object-cover border-[3px] border-[var(--brand-primary)] rounded-none",
    item: "flex items-center gap-6 py-6 hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-inset",
    itemMeta:
      "ml-auto text-xs uppercase tracking-widest tabular-nums text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    itemSubtitle: "text-sm text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    itemTitle:
      "text-xl leading-snug font-[family-name:var(--brand-font-heading)] text-[var(--brand-fg)]",
    list: "flex flex-col divide-y divide-dashed divide-[var(--brand-border)] border-t-[3px] border-[var(--brand-primary)]",
    root: "w-full bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] shadow-[6px_6px_0_var(--brand-primary)] p-8 flex flex-col gap-6 font-[family-name:var(--brand-font-body)]",
    search:
      "w-full bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] px-4 py-3 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] rounded-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-bg)]",
    skeleton: "h-16 w-full bg-[var(--brand-border)] animate-pulse rounded-none",
  },
  DataTable: {
    cell: "px-4 py-4 align-middle tabular-nums text-[var(--brand-fg)]",
    empty:
      "py-16 text-center text-xs uppercase tracking-widest text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    error:
      "border-[3px] border-red-600 px-4 py-3 text-sm text-red-600 font-[family-name:var(--brand-font-body)]",
    filter:
      "bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] px-4 py-3 text-xs uppercase tracking-widest font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)] rounded-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-bg)]",
    head: "border-b-[3px] border-[var(--brand-primary)]",
    headCell:
      "px-4 py-4 text-left text-xs uppercase tracking-widest font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)] whitespace-nowrap",
    pageButton:
      "inline-flex items-center justify-center min-w-11 px-4 py-2 bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest tabular-nums text-[var(--brand-fg)] rounded-none hover:bg-[var(--brand-primary)] hover:text-[var(--brand-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-bg)] disabled:opacity-40",
    pagination:
      "flex items-center justify-between gap-4 pt-5 mt-5 border-t-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest text-[var(--brand-fg-muted)]",
    root: "w-full bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] shadow-[6px_6px_0_var(--brand-primary)] p-6 font-[family-name:var(--brand-font-body)]",
    row: "border-b border-dashed border-[var(--brand-border)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-inset",
    search:
      "flex-1 min-w-56 bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] px-4 py-3 text-sm font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] rounded-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-bg)]",
    skeleton: "h-5 w-full bg-[var(--brand-border)] animate-pulse rounded-none",
    table:
      "w-full border-collapse text-sm font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    toolbar:
      "flex flex-wrap items-center gap-4 pb-5 mb-5 border-b-[3px] border-[var(--brand-primary)]",
  },
};
