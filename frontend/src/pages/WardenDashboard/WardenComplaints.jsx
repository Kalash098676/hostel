import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, ClipboardList, Download, Loader } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { usePagination } from "../../hooks/usePagination";
import { useToast } from "../../hooks/useToast";
import Modal from "../../components/ui/Modal";
import { Avatar, EmptyState, ErrorState, Field, PageHeader, Pagination, SearchInput, SkeletonRows, Spinner, StatCard, StatusBadge } from "../../components/ui";
import { downloadCsv, formatDate, formatDateTime, humanize } from "../../utils/format";

const STATUSES = ["PENDING", "IN_PROGRESS", "RESOLVED"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];

function UpdateComplaint({ complaint, onClose, onSaved }) {
  const toast = useToast();
  const [status, setStatus] = useState(complaint.status);
  const [priority, setPriority] = useState(complaint.priority || "MEDIUM");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changed = status !== complaint.status || priority !== complaint.priority;

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const { data } = await api.put(`/api/complaint/${complaint._id}`, { status, priority });
      toast.success("Complaint updated");
      onSaved({ ...complaint, ...data, userId: complaint.userId });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update the complaint"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={complaint.title}
      description={`Filed ${formatDateTime(complaint.createdAt)}`}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={save} disabled={saving || !changed}>
            {saving && <Spinner />} Save changes
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-xl bg-surface-2 p-3">
          <Avatar name={complaint.userId?.name || "?"} size="h-9 w-9 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{complaint.userId?.name || "Deleted student"}</p>
            <p className="truncate text-xs text-ink-3">{complaint.userId?.email}</p>
          </div>
          <span className="badge badge-neutral">Room {complaint.roomId}</span>
        </div>
        <p className="text-sm leading-relaxed whitespace-pre-wrap text-ink-2">{complaint.description}</p>
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Status">
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Status">
              {STATUSES.map((s) => (
                <button key={s} type="button" className="choice px-2 py-2 text-xs" aria-pressed={status === s} onClick={() => setStatus(s)}>
                  {humanize(s)}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Priority">
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Priority">
              {PRIORITIES.map((p) => (
                <button key={p} type="button" className="choice px-2 py-2 text-xs" aria-pressed={priority === p} onClick={() => setPriority(p)}>
                  {humanize(p)}
                </button>
              ))}
            </div>
          </Field>
        </div>
      </div>
    </Modal>
  );
}

export default function WardenComplaints() {
  const { data, loading, error, reload, setData } = useApi("/api/complaint", []);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [selected, setSelected] = useState(null);

  const list = useMemo(() => data || [], [data]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter(
      (c) =>
        (!status || c.status === status) &&
        (!priority || c.priority === priority) &&
        (!s || `${c.title} ${c.description} ${c.userId?.name || ""} ${c.roomId}`.toLowerCase().includes(s))
    );
  }, [list, q, status, priority]);
  const pager = usePagination(filtered, 20);
  const count = (st) => list.filter((c) => c.status === st).length;
  const urgent = list.filter((c) => c.priority === "HIGH" && c.status !== "RESOLVED").length;

  const exportCsv = () =>
    downloadCsv(`complaints-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Title", "Description", "Student", "Email", "Room", "Status", "Priority", "Filed"],
      ...filtered.map((c) => [c.title, c.description, c.userId?.name, c.userId?.email, c.roomId, c.status, c.priority, formatDate(c.createdAt)]),
    ]);

  return (
    <>
      <PageHeader
        title="Complaints"
        description="Triage, prioritise and resolve resident issues."
        actions={
          <button className="btn btn-secondary" onClick={exportCsv} disabled={!filtered.length}>
            <Download className="h-4 w-4" /> Export
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={ClipboardList} label="Total" value={list.length.toLocaleString()} loading={loading} />
        <StatCard icon={CalendarClock} tone="warning" label="Pending" value={count("PENDING").toLocaleString()} loading={loading} />
        <StatCard icon={Loader} tone="brand" label="In progress" value={count("IN_PROGRESS").toLocaleString()} loading={loading} />
        <StatCard icon={CheckCircle2} tone="success" label="Resolved" value={count("RESOLVED").toLocaleString()} loading={loading} hint={urgent ? `${urgent} open high-priority` : undefined} />
      </div>

      <section className="card mt-6 overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-line p-4 lg:flex-row lg:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search title, student or room" className="lg:max-w-xs lg:flex-1" />
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <select className="input sm:w-40" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
              <option value="">Any status</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </select>
            <select className="input sm:w-40" value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
              <option value="">Any priority</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {humanize(p)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-5">
            <SkeletonRows rows={8} />
          </div>
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={ClipboardList} title={list.length ? "No complaints match" : "No complaints yet"} description={list.length ? "Try a different search or filter." : "Complaints filed by students will appear here."} />
        ) : (
          <>
            <div className="relative overflow-x-auto">
              <table className="table min-w-[720px]">
                <thead>
                  <tr>
                    <th>Complaint</th>
                    <th>Student</th>
                    <th>Room</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Filed</th>
                  </tr>
                </thead>
                <tbody>
                  {pager.pageItems.map((c) => (
                    <tr key={c._id} className="cursor-pointer" onClick={() => setSelected(c)}>
                      <td className="max-w-xs">
                        <button className="block max-w-full text-left" onClick={(e) => { e.stopPropagation(); setSelected(c); }}>
                          <span className="flex min-w-0 items-center gap-1.5 font-medium text-ink">
                            {c.priority === "HIGH" && c.status !== "RESOLVED" && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" aria-label="Urgent" />}
                            <span className="truncate">{c.title}</span>
                          </span>
                          <span className="block truncate text-xs text-ink-3">{c.description}</span>
                        </button>
                      </td>
                      <td className="truncate">{c.userId?.name || <span className="text-ink-3">Deleted</span>}</td>
                      <td className="tabular-nums">{c.roomId}</td>
                      <td>
                        <StatusBadge status={c.priority} />
                      </td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="whitespace-nowrap text-ink-3">{formatDate(c.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pager} onPage={pager.setPage} noun="complaints" />
          </>
        )}
      </section>

      {selected && <UpdateComplaint complaint={selected} onClose={() => setSelected(null)} onSaved={(c) => setData((l) => l.map((x) => (x._id === c._id ? c : x)))} />}
    </>
  );
}
