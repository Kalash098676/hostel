import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  AlertCircle, CalendarClock, CheckCircle2, ChevronRight, ClipboardList, Droplet, Plug, Plus, Snowflake, Wifi, Wrench,
} from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import Modal from "../../components/ui/Modal";
import { EmptyState, ErrorState, Field, IconTile, PageHeader, SkeletonRows, Spinner, StatCard, StatusBadge } from "../../components/ui";
import { formatDate, formatDateTime } from "../../utils/format";

/** Pick an icon from whole words in the title (so "back" doesn't match "ac"). */
function iconFor(title = "") {
  const t = title.toLowerCase();
  if (/\b(water|leak\w*|tap|plumb\w*|drain)\b/.test(t)) return { icon: Droplet, tone: "brand" };
  if (/\b(wi-?fi|internet|network|lan)\b/.test(t)) return { icon: Wifi, tone: "accent" };
  if (/\b(ac|a\/c|air ?con\w*|cool\w*|heat\w*|temperature)\b/.test(t)) return { icon: Snowflake, tone: "brand" };
  if (/\b(light|fan|switch|socket|electric\w*|power)\b/.test(t)) return { icon: Plug, tone: "warning" };
  if (/\b(door|window|bed|chair|table|furniture|lock)\b/.test(t)) return { icon: Wrench, tone: "neutral" };
  return { icon: AlertCircle, tone: "warning" };
}

const FILTERS = [
  { id: "ALL", label: "All" },
  { id: "PENDING", label: "Pending" },
  { id: "IN_PROGRESS", label: "In progress" },
  { id: "RESOLVED", label: "Resolved" },
];

function ComplaintForm({ open, onClose, defaultRoom, onCreated }) {
  const toast = useToast();
  const [form, setForm] = useState({ title: "", description: "", roomId: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const room = form.roomId || (defaultRoom && defaultRoom !== "Not Assigned" ? defaultRoom : "");

  const close = () => {
    setForm({ title: "", description: "", roomId: "" });
    setError("");
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !room.trim()) {
      setError("Fill in the title, room number and description.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post("/api/complaint", { title: form.title.trim(), description: form.description.trim(), roomId: room.trim() });
      onCreated(data);
      toast.success("Complaint filed — the warden has been notified");
      close();
    } catch (err) {
      setError(getErrorMessage(err, "Could not file the complaint"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="New complaint"
      description="Describe the issue and the hostel office will pick it up."
      footer={
        <>
          <button className="btn btn-secondary" onClick={close}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" form="complaint-form" disabled={submitting}>
            {submitting && <Spinner />} {submitting ? "Filing…" : "File complaint"}
          </button>
        </>
      }
    >
      <form id="complaint-form" onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <Field label="Title" htmlFor="c-title">
          <input id="c-title" className="input" maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Water leaking from bathroom tap" required />
        </Field>
        <Field label="Room number" htmlFor="c-room" hint={defaultRoom && defaultRoom !== "Not Assigned" ? "Filled in from your profile." : undefined}>
          <input id="c-room" className="input" maxLength={20} value={room} onChange={(e) => setForm({ ...form, roomId: e.target.value })} placeholder="e.g. A-204" required />
        </Field>
        <Field label="Description" htmlFor="c-desc">
          <textarea id="c-desc" rows={5} maxLength={2000} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What’s wrong, where exactly, and since when?" required />
        </Field>
      </form>
    </Modal>
  );
}

export default function Complaints() {
  const location = useLocation();
  const { data, loading, error, reload, setData } = useApi("/api/complaint/my", []);
  const profile = useApi("/api/student/profile");
  const [composing, setComposing] = useState(Boolean(location.state?.compose));
  const [filter, setFilter] = useState("ALL");
  const [selected, setSelected] = useState(null);

  const list = useMemo(() => data || [], [data]);
  const counts = useMemo(() => {
    const c = { ALL: list.length, PENDING: 0, IN_PROGRESS: 0, RESOLVED: 0 };
    list.forEach((x) => (c[x.status] = (c[x.status] || 0) + 1));
    return c;
  }, [list]);
  const shown = filter === "ALL" ? list : list.filter((c) => c.status === filter);

  return (
    <>
      <PageHeader
        title="Complaints"
        description="Report hostel issues and track them until they’re fixed."
        actions={
          <button className="btn btn-primary" onClick={() => setComposing(true)}>
            <Plus className="h-4 w-4" /> New complaint
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard icon={ClipboardList} label="Total filed" value={counts.ALL} loading={loading} />
        <StatCard icon={CalendarClock} tone="warning" label="Awaiting action" value={counts.PENDING + counts.IN_PROGRESS} loading={loading} />
        <StatCard icon={CheckCircle2} tone="success" label="Resolved" value={counts.RESOLVED} loading={loading} />
      </div>

      <section className="card mt-6">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <h2 className="section-title">Your complaints</h2>
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button key={f.id} role="tab" aria-selected={filter === f.id} className="choice shrink-0 px-3 py-1.5 text-xs" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.label} <span className="tabular-nums text-ink-3">{counts[f.id] || 0}</span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-5">
            <SkeletonRows />
          </div>
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={list.length ? "Nothing in this filter" : "No complaints yet"}
            description={list.length ? "Try a different status." : "If something in your room needs fixing, file a complaint."}
            action={
              !list.length && (
                <button className="btn btn-primary" onClick={() => setComposing(true)}>
                  <Plus className="h-4 w-4" /> New complaint
                </button>
              )
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((c) => {
              const { icon, tone } = iconFor(c.title);
              return (
                <li key={c._id}>
                  <button onClick={() => setSelected(c)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-2/60 sm:gap-4 sm:px-5">
                    <IconTile icon={icon} tone={tone} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{c.title}</span>
                      <span className="mt-0.5 block truncate text-sm text-ink-3">{c.description}</span>
                      <span className="mt-1 block text-xs text-ink-3">
                        {formatDate(c.createdAt)} · Room {c.roomId}
                      </span>
                    </span>
                    <StatusBadge status={c.status} />
                    <ChevronRight className="hidden h-4 w-4 shrink-0 text-ink-3 sm:block" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ComplaintForm open={composing} onClose={() => setComposing(false)} defaultRoom={profile.data?.roomId} onCreated={(c) => setData((prev) => [c, ...(prev || [])])} />

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title || ""} size="md">
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={selected.status} />
              {selected.priority && <StatusBadge status={selected.priority} label={`${selected.priority.charAt(0)}${selected.priority.slice(1).toLowerCase()} priority`} />}
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-ink-2">{selected.description}</p>
            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-surface-2 p-4 text-sm">
              <div>
                <dt className="text-ink-3">Room</dt>
                <dd className="font-medium text-ink">{selected.roomId}</dd>
              </div>
              <div>
                <dt className="text-ink-3">Filed</dt>
                <dd className="font-medium text-ink">{formatDateTime(selected.createdAt)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-ink-3">Last update</dt>
                <dd className="font-medium text-ink">{formatDateTime(selected.updatedAt || selected.createdAt)}</dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>
    </>
  );
}
