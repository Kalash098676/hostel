import { useState } from "react";
import { BadgeCheck, Calendar, Clock, Phone, Plus, Trash2 } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import Modal from "../ui/Modal";
import { EmptyState, ErrorState, Field, SkeletonRows, Spinner, StatusBadge } from "../ui";
import { formatDate } from "../../utils/format";

const RELATIONS = ["Parent", "Guardian", "Sibling", "Relative", "Friend", "Official"];
const SLOTS = [
  { value: "09:00 AM", label: "9 AM – 12 PM" },
  { value: "12:00 PM", label: "12 – 3 PM" },
  { value: "03:00 PM", label: "3 – 6 PM" },
  { value: "06:00 PM", label: "6 – 8 PM" },
];
const today = () => new Date().toISOString().split("T")[0];
const emptyForm = () => ({ visitorName: "", relation: "Parent", phone: "", visitDate: today(), visitTime: "09:00 AM", reason: "" });

function PassList({ onRequest }) {
  const toast = useToast();
  const { data: passes, loading, error, reload, setData } = useApi("/api/visitor-pass/my", []);
  const [busy, setBusy] = useState(null);

  const cancel = async (pass) => {
    const ok = await toast.confirm({
      title: "Cancel this visitor pass?",
      message: `${pass.visitorName}’s pass for ${formatDate(pass.visitDate)} will be removed.`,
      confirmLabel: "Cancel pass",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(pass._id);
    try {
      await api.delete(`/api/visitor-pass/${pass._id}`);
      setData((list) => list.filter((p) => p._id !== pass._id));
      toast.success("Visitor pass cancelled");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not cancel the pass"));
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <SkeletonRows rows={3} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!passes.length)
    return (
      <EmptyState
        icon={BadgeCheck}
        title="No visitor passes yet"
        description="Request a pass and your warden will approve it."
        action={
          <button className="btn btn-primary" onClick={onRequest}>
            <Plus className="h-4 w-4" /> Request a pass
          </button>
        }
      />
    );

  return (
    <ul className="space-y-3">
      {passes.map((p) => (
        <li key={p._id} className="rounded-xl border border-line p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-ink">
                {p.visitorName} <span className="font-normal text-ink-3">· {p.relation}</span>
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-3">
                <Phone className="h-3.5 w-3.5" aria-hidden /> {p.phone}
              </p>
            </div>
            <StatusBadge status={p.status} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-2">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-ink-3" aria-hidden /> {formatDate(p.visitDate)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-ink-3" aria-hidden /> {p.visitTime}
            </span>
          </div>
          {p.reason && <p className="mt-2 text-sm text-ink-3">{p.reason}</p>}
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
            <span className="text-xs text-ink-3">
              Pass code <code className="ml-1 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-ink">{p.passCode}</code>
            </span>
            <button className="btn btn-ghost btn-sm text-rose-600 dark:text-rose-400" onClick={() => cancel(p)} disabled={busy === p._id}>
              {busy === p._id ? <Spinner className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />} Cancel
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function RequestForm({ onDone }) {
  const toast = useToast();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.visitorName.trim() || !form.phone.trim() || !form.reason.trim()) {
      setError("Fill in the visitor’s name, phone and the reason for the visit.");
      return;
    }
    if (form.visitDate < today()) {
      setError("The visit date can’t be in the past.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await api.post("/api/visitor-pass", form);
      toast.success("Pass requested — your warden will review it");
      onDone();
    } catch (err) {
      setError(getErrorMessage(err, "Could not request the pass"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form id="visitor-pass-form" onSubmit={submit} className="space-y-4" noValidate>
      {error && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Visitor name" htmlFor="vp-name">
          <input id="vp-name" className="input" value={form.visitorName} onChange={set("visitorName")} placeholder="Full name" required />
        </Field>
        <Field label="Relation" htmlFor="vp-rel">
          <select id="vp-rel" className="input" value={form.relation} onChange={set("relation")}>
            {RELATIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Phone" htmlFor="vp-phone">
          <input id="vp-phone" type="tel" className="input" value={form.phone} onChange={set("phone")} placeholder="98765 43210" required />
        </Field>
        <Field label="Date" htmlFor="vp-date">
          <input id="vp-date" type="date" min={today()} className="input" value={form.visitDate} onChange={set("visitDate")} required />
        </Field>
        <Field label="Time slot" htmlFor="vp-time">
          <select id="vp-time" className="input" value={form.visitTime} onChange={set("visitTime")}>
            {SLOTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Reason for visit" htmlFor="vp-reason">
        <textarea id="vp-reason" rows={3} maxLength={300} className="input" value={form.reason} onChange={set("reason")} placeholder="e.g. Dropping off luggage" required />
      </Field>
      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={submitting}>
        {submitting && <Spinner />} {submitting ? "Requesting…" : "Request pass"}
      </button>
    </form>
  );
}

export default function VisitorPassModal({ isOpen, onClose }) {
  const [tab, setTab] = useState("list");
  return (
    <Modal open={isOpen} onClose={onClose} title="Visitor passes" description="Request entry passes for your visitors and track approval." size="lg">
      <div className="mb-4 inline-flex rounded-lg bg-surface-2 p-1" role="tablist">
        {[
          ["list", "My passes"],
          ["new", "New request"],
        ].map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${tab === id ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "list" ? <PassList onRequest={() => setTab("new")} /> : <RequestForm onDone={() => setTab("list")} />}
    </Modal>
  );
}
