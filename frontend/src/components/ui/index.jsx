import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Loader2, RefreshCw, Search } from "lucide-react";

/* ───────────────────────── Loading ───────────────────────── */

export function Spinner({ className = "h-4 w-4" }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden />;
}

export function PageLoader({ label = "Loading…" }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-ink-3" role="status">
      <Spinner className="h-6 w-6 text-brand-600 dark:text-brand-300" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

/** Grey placeholder rows that match a card list while data loads. */
export function SkeletonRows({ rows = 5 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="skeleton h-9 w-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── Page structure ───────────────────────── */

export function PageHeader({ title, description, actions, eyebrow }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-xl font-semibold text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-3">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, compact = false }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? "py-8" : "py-14"} px-6`}>
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-2 text-ink-3 ring-1 ring-line">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-3">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center" role="alert">
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
        <AlertTriangle className="h-5 w-5" aria-hidden />
      </span>
      <p className="text-sm font-semibold text-ink">Couldn’t load this page</p>
      <p className="mt-1 max-w-md text-sm text-ink-3">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-secondary mt-4">
          <RefreshCw className="h-4 w-4" /> Try again
        </button>
      )}
    </div>
  );
}

/* ───────────────────────── Data display ───────────────────────── */

const TONES = {
  brand: "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300",
  success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
  warning: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
  danger: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400",
  accent: "bg-accent-50 text-accent-700 dark:bg-accent-500/10 dark:text-accent-500",
  info: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300",
  neutral: "bg-surface-2 text-ink-2",
};

export function IconTile({ icon: Icon, tone = "brand", className = "h-9 w-9" }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-lg ${TONES[tone] || TONES.neutral} ${className}`}>
      <Icon className="h-4.5 w-4.5" aria-hidden />
    </span>
  );
}

export function StatCard({ icon, tone = "brand", label, value, hint, loading = false }) {
  return (
    <div className="card card-pad flex items-start gap-3.5">
      {icon && <IconTile icon={icon} tone={tone} />}
      <div className="min-w-0">
        <p className="truncate text-[13px] text-ink-3">{label}</p>
        {loading ? (
          <div className="skeleton mt-1.5 h-6 w-16" />
        ) : (
          <p className="mt-0.5 text-2xl font-semibold tabular-nums text-ink">{value}</p>
        )}
        {hint && <p className="mt-0.5 truncate text-xs text-ink-3">{hint}</p>}
      </div>
    </div>
  );
}

/** One ratio against a whole: label, figure, and a thin bar on a same-hue track. */
export function Meter({ label, value, max, suffix }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div title={`${label}: ${value.toLocaleString()} of ${max.toLocaleString()} (${pct}%)`}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="truncate text-ink-2">{label}</span>
        <span className="shrink-0 tabular-nums text-ink">
          {value.toLocaleString()}
          <span className="text-ink-3"> {suffix ?? `/ ${max.toLocaleString()}`}</span>
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-viz-track"
        role="meter"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div className="h-full rounded-full bg-viz transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Avatar({ name = "", size = "h-9 w-9 text-sm" }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-200 ${size}`}
      aria-hidden
    >
      {initials}
    </span>
  );
}

const STATUS = {
  PENDING: ["badge-warning", "Pending"],
  IN_PROGRESS: ["badge-info", "In progress"],
  RESOLVED: ["badge-success", "Resolved"],
  APPROVED: ["badge-success", "Approved"],
  REJECTED: ["badge-danger", "Rejected"],
  EXPIRED: ["badge-neutral", "Expired"],
  VERIFIED: ["badge-success", "Verified"],
  AVAILABLE: ["badge-success", "Available"],
  FULL: ["badge-neutral", "Full"],
  MAINTENANCE: ["badge-warning", "Maintenance"],
  INCOMPLETE: ["badge-warning", "Incomplete"],
  COMPLETE: ["badge-info", "Complete"],
  CONFIRMED: ["badge-success", "Room assigned"],
  HIGH: ["badge-danger", "High"],
  MEDIUM: ["badge-warning", "Medium"],
  LOW: ["badge-neutral", "Low"],
};

/** Status colour always paired with a text label (never colour alone). */
export function StatusBadge({ status, label }) {
  const [cls, text] = STATUS[status] || ["badge-neutral", status];
  return (
    <span className={`badge ${cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden />
      {label || text}
    </span>
  );
}

/* ───────────────────────── Inputs ───────────────────────── */

export function Field({ label, htmlFor, error, hint, children, className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>
      )}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…", className = "", label }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label || placeholder}
        className="input pl-9"
      />
    </div>
  );
}

/* ───────────────────────── Pagination ───────────────────────── */

export function Pagination({ page, pageCount, total, start, pageSize, onPage, noun = "results" }) {
  if (total === 0) return null;
  const end = Math.min(start + pageSize, total);
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm sm:flex-row">
      <p className="text-ink-3">
        Showing <span className="font-medium text-ink tabular-nums">{start + 1}–{end}</span> of{" "}
        <span className="font-medium text-ink tabular-nums">{total.toLocaleString()}</span> {noun}
      </p>
      {pageCount > 1 && (
        <div className="flex items-center gap-1">
          <button className="btn btn-secondary btn-sm" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <span className="px-2 tabular-nums text-ink-2">
            {page} / {pageCount}
          </span>
          <button className="btn btn-secondary btn-sm" onClick={() => onPage(page + 1)} disabled={page >= pageCount} aria-label="Next page">
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
