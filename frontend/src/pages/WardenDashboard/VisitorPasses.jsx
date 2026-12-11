import { useMemo, useState } from "react";
import { Ban, CheckCircle2, Clock, Plus, ShieldCheck, TimerOff, XCircle } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { usePagination } from "../../hooks/usePagination";
import { useToast } from "../../hooks/useToast";
import Modal from "../../components/ui/Modal";
import StudentPicker from "../../components/ui/StudentPicker";
import { EmptyState, ErrorState, Field, PageHeader, Pagination, SearchInput, SkeletonRows, Spinner, StatCard, StatusBadge } from "../../components/ui";
import { formatDate } from "../../utils/format";

const RELATIONS = ["Parent", "Guardian", "Sibling", "Relative", "Friend", "Official"];
const TABS = [
  { id: "PENDING", label: "To review" },
  { id: "APPROVED", label: "Approved" },
  { id: "REJECTED", label: "Rejected" },
  { id: "EXPIRED", label: "Expired" },
  { id: "", label: "All" },
];
const today = () => new Date().toISOString().split("T")[0];

function IssuePass({ onClose, onIssued }) {
  const toast = useToast();
  const students = useApi("/api/warden/all-students", []);
  const [f, setF] = useState({ studentId: "", visitorName: "", relation: "Parent", phone: "", visitDate: today(), visitTime: "10:00 AM", reason: "", status: "APPROVED" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.studentId) return setError("Choose the student this visitor is for.");
    if (!f.visitorName.trim() || !f.phone.trim() || !f.visitTime.trim()) return setError("Fill in the visitor’s name, phone and time.");
    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/api/visitor-pass", { ...f, reason: f.reason.trim() || "Personal visit" });
      toast.success(`Pass ${data.passCode} issued`);
      onIssued(data);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not issue the pass"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Issue a visitor pass"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" form="issue-form" disabled={saving}>
            {saving && <Spinner />} Issue pass
          </button>
        </>
      }
    >
      <form id="issue-form" onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <Field label="Student" htmlFor="issue-student" error={students.error}>
          <StudentPicker id="issue-student" students={students.data} loading={students.loading} value={f.studentId} onChange={(id) => setF({ ...f, studentId: id })} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Visitor name" htmlFor="issue-name">
            <input id="issue-name" className="input" value={f.visitorName} onChange={set("visitorName")} />
          </Field>
          <Field label="Relation" htmlFor="issue-rel">
            <select id="issue-rel" className="input" value={f.relation} onChange={set("relation")}>
              {RELATIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
          <Field label="Phone" htmlFor="issue-phone">
            <input id="issue-phone" type="tel" className="input" value={f.phone} onChange={set("phone")} />
          </Field>
          <Field label="Status" htmlFor="issue-status">
            <select id="issue-status" className="input" value={f.status} onChange={set("status")}>
              <option value="APPROVED">Approved now</option>
              <option value="PENDING">Pending review</option>
            </select>
          </Field>
          <Field label="Date" htmlFor="issue-date">
            <input id="issue-date" type="date" className="input" value={f.visitDate} onChange={set("visitDate")} />
          </Field>
          <Field label="Time" htmlFor="issue-time">
            <input id="issue-time" className="input" value={f.visitTime} onChange={set("visitTime")} placeholder="e.g. 10:30 AM" />
          </Field>
        </div>
        <Field label="Reason" htmlFor="issue-reason">
          <input id="issue-reason" className="input" maxLength={300} value={f.reason} onChange={set("reason")} placeholder="e.g. Dropping off books" />
        </Field>
      </form>
    </Modal>
  );
}

export default function VisitorPasses() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi("/api/visitor-pass/all", []);
  const [tab, setTab] = useState("PENDING");
  const [q, setQ] = useState("");
  const [issuing, setIssuing] = useState(false);
  const [busy, setBusy] = useState(null);

  const passes = useMemo(() => data || [], [data]);
  const count = (s) => passes.filter((p) => p.status === s).length;
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return passes.filter(
      (p) => (!tab || p.status === tab) && (!s || `${p.visitorName} ${p.passCode} ${p.userId?.name || ""}`.toLowerCase().includes(s))
    );
  }, [passes, tab, q]);
  const pager = usePagination(filtered, 20);

  const setStatus = async (pass, status) => {
    setBusy(pass._id);
    try {
      await api.put(`/api/visitor-pass/${pass._id}/status`, { status });
      setData((l) => l.map((p) => (p._id === pass._id ? { ...p, status } : p)));
      toast.success(`Pass ${pass.passCode} ${status.toLowerCase()}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the pass"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Visitor passes"
        description="Review requests and issue entry passes."
        actions={
          <button className="btn btn-primary" onClick={() => setIssuing(true)}>
            <Plus className="h-4 w-4" /> Issue pass
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={Clock} tone="warning" label="To review" value={count("PENDING").toLocaleString()} loading={loading} />
        <StatCard icon={CheckCircle2} tone="success" label="Approved" value={count("APPROVED").toLocaleString()} loading={loading} />
        <StatCard icon={XCircle} tone="danger" label="Rejected" value={count("REJECTED").toLocaleString()} loading={loading} />
        <StatCard icon={TimerOff} tone="neutral" label="Expired" value={count("EXPIRED").toLocaleString()} loading={loading} />
      </div>

      <section className="card mt-6 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Filter by status">
            {TABS.map((t) => (
              <button key={t.label} role="tab" aria-selected={tab === t.id} aria-pressed={tab === t.id} className="choice shrink-0 px-3 py-1.5 text-xs" onClick={() => setTab(t.id)}>
                {t.label} <span className="tabular-nums text-ink-3">{t.id ? count(t.id) : passes.length}</span>
              </button>
            ))}
          </div>
          <SearchInput value={q} onChange={setQ} placeholder="Visitor, student or pass code" className="lg:w-72" />
        </div>

        {loading ? (
          <div className="p-5">
            <SkeletonRows rows={6} />
          </div>
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={ShieldCheck} title={tab === "PENDING" && !q ? "All caught up" : "No passes found"} description={tab === "PENDING" && !q ? "There are no pass requests waiting for review." : "Try another tab or search."} />
        ) : (
          <>
            <div className="relative overflow-x-auto">
              <table className="table min-w-[820px]">
                <thead>
                  <tr>
                    <th>Visitor</th>
                    <th>Student</th>
                    <th>Visit</th>
                    <th>Pass code</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pager.pageItems.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <p className="font-medium text-ink">{p.visitorName}</p>
                        <p className="text-xs text-ink-3">
                          {p.relation} · {p.phone}
                        </p>
                      </td>
                      <td>
                        <p className="text-ink-2">{p.userId?.name || "Deleted student"}</p>
                        <p className="max-w-[14rem] truncate text-xs text-ink-3" title={p.reason}>
                          {p.reason}
                        </p>
                      </td>
                      <td className="whitespace-nowrap">
                        {formatDate(p.visitDate)}
                        <span className="block text-xs text-ink-3">{p.visitTime}</span>
                      </td>
                      <td>
                        <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-ink">{p.passCode}</code>
                      </td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          {p.status === "PENDING" && (
                            <>
                              <button className="btn btn-success btn-sm" onClick={() => setStatus(p, "APPROVED")} disabled={busy === p._id}>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button className="btn btn-secondary btn-sm" onClick={() => setStatus(p, "REJECTED")} disabled={busy === p._id}>
                                <Ban className="h-3.5 w-3.5" /> Reject
                              </button>
                            </>
                          )}
                          {p.status === "APPROVED" && (
                            <button className="btn btn-secondary btn-sm" onClick={() => setStatus(p, "EXPIRED")} disabled={busy === p._id}>
                              <TimerOff className="h-3.5 w-3.5" /> Mark expired
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pager} onPage={pager.setPage} noun="passes" />
          </>
        )}
      </section>

      {issuing && <IssuePass onClose={() => setIssuing(false)} onIssued={(p) => setData((l) => [p, ...(l || [])])} />}
    </>
  );
}
