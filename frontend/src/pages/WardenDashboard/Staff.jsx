import { useMemo, useState } from "react";
import { Check, Copy, KeyRound, Mail, RefreshCw, Trash2, UserCog, UserPlus } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { usePagination } from "../../hooks/usePagination";
import { useToast } from "../../hooks/useToast";
import Modal from "../../components/ui/Modal";
import { Avatar, EmptyState, ErrorState, Field, PageHeader, Pagination, SearchInput, SkeletonRows, Spinner } from "../../components/ui";
import { HOSTELS, humanize, isWarden } from "../../utils/format";

const DEPARTMENTS = ["MAINTENANCE", "SECURITY", "HOUSEKEEPING", "MESS", "CLEANING", "LAUNDRY"];
const SHIFTS = ["MORNING", "AFTERNOON", "NIGHT", "FULL_DAY"];

/** 12-character password from a cryptographically secure source. */
function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%";
  const bytes = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function CopyButton({ text, label }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="icon-btn h-8 w-8"
      aria-label={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          setDone(false);
        }
      }}
    >
      {done ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}

function RegisterStaff({ onClose, onCreated }) {
  const [f, setF] = useState(() => ({ name: "", email: "", dept: "MAINTENANCE", shift: "MORNING", hostelType: "BOYS_HOSTEL", generatedPassword: generatePassword() }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim() || !f.email.trim()) return setError("Enter the staff member’s name and email.");
    if (f.generatedPassword.length < 6) return setError("The password must be at least 6 characters.");
    setSaving(true);
    setError("");
    try {
      await api.post("/api/warden/register-staff", { ...f, name: f.name.trim(), email: f.email.trim() });
      setCreated({ name: f.name.trim(), email: f.email.trim().toLowerCase(), password: f.generatedPassword });
      onCreated();
    } catch (err) {
      setError(getErrorMessage(err, "Could not create the account"));
    } finally {
      setSaving(false);
    }
  };

  if (created)
    return (
      <Modal open onClose={onClose} title="Account created" description="Share these credentials with the staff member now — the password won’t be shown again." footer={<button className="btn btn-primary" onClick={onClose}>Done</button>}>
        <dl className="space-y-3 rounded-xl border border-line p-4 text-sm">
          {[
            ["Name", created.name],
            ["Email", created.email],
            ["Password", created.password],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center gap-3">
              <dt className="w-20 shrink-0 text-ink-3">{k}</dt>
              <dd className={`min-w-0 flex-1 truncate text-ink ${k === "Password" ? "font-mono" : "font-medium"}`}>{v}</dd>
              {k !== "Name" && <CopyButton text={v} label={k.toLowerCase()} />}
            </div>
          ))}
        </dl>
      </Modal>
    );

  return (
    <Modal
      open
      onClose={onClose}
      title="Add staff member"
      description="Creates a staff login for maintenance, security, mess or housekeeping."
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" form="staff-form" disabled={saving}>
            {saving && <Spinner />} Create account
          </button>
        </>
      }
    >
      <form id="staff-form" onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="st-name">
            <input id="st-name" className="input" value={f.name} onChange={set("name")} required />
          </Field>
          <Field label="Email" htmlFor="st-email">
            <input id="st-email" type="email" className="input" value={f.email} onChange={set("email")} required />
          </Field>
          <Field label="Department" htmlFor="st-dept">
            <select id="st-dept" className="input" value={f.dept} onChange={set("dept")}>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {humanize(d)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Shift" htmlFor="st-shift">
            <select id="st-shift" className="input" value={f.shift} onChange={set("shift")}>
              {SHIFTS.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Hostel" htmlFor="st-hostel">
            <select id="st-hostel" className="input" value={f.hostelType} onChange={set("hostelType")}>
              {HOSTELS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Password" htmlFor="st-pass" hint="Generated for you. You can edit it.">
            <div className="flex gap-1.5">
              <input id="st-pass" className="input font-mono" value={f.generatedPassword} onChange={set("generatedPassword")} />
              <button type="button" className="btn btn-secondary px-2.5" onClick={() => setF({ ...f, generatedPassword: generatePassword() })} aria-label="Generate a new password">
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </Field>
        </div>
      </form>
    </Modal>
  );
}

export default function Staff() {
  const toast = useToast();
  const { user } = useAuth();
  const canManage = isWarden(user);
  const { data, loading, error, reload, setData } = useApi("/api/warden/all-staff", []);
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data || []).filter((x) => !s || `${x.name} ${x.email} ${x.dept} ${x.shift}`.toLowerCase().includes(s));
  }, [data, q]);
  // Hundreds of staff cards at once made the page slow; show them a page at a time.
  const pager = usePagination(filtered, 24);

  const remove = async (s) => {
    const ok = await toast.confirm({ title: `Remove ${s.name}?`, message: "Their staff login will be deleted.", confirmLabel: "Remove", tone: "danger" });
    if (!ok) return;
    try {
      await api.delete(`/api/warden/staff/${s.id}`);
      setData((l) => l.filter((x) => x.id !== s.id));
      toast.success(`${s.name} removed`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not remove the staff member"));
    }
  };

  return (
    <>
      <PageHeader
        title="Staff"
        description="Maintenance, security, mess and housekeeping team."
        actions={
          canManage && (
            <button className="btn btn-primary" onClick={() => setAdding(true)}>
              <UserPlus className="h-4 w-4" /> Add staff
            </button>
          )
        }
      />

      <div className="mb-4 max-w-sm">
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email or department" />
      </div>

      {loading ? (
        <div className="card p-5">
          <SkeletonRows />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={UserCog} title={data?.length ? "No staff match your search" : "No staff yet"} description={data?.length ? "Try a different search." : canManage ? "Add your first staff member." : undefined} />
        </div>
      ) : (
        <>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {pager.pageItems.map((s) => (
            <li key={s.id} className="card p-4">
              <div className="flex items-start gap-3">
                <Avatar name={s.name} size="h-10 w-10 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{s.name}</p>
                  <a href={`mailto:${s.email}`} className="flex min-w-0 items-center gap-1 text-sm text-ink-3 hover:text-ink">
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="truncate">{s.email}</span>
                  </a>
                </div>
                {canManage && (
                  <button className="icon-btn h-8 w-8 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400" onClick={() => remove(s)} aria-label={`Remove ${s.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <span className="badge badge-brand">{humanize(s.dept)}</span>
                <span className="badge badge-neutral">{humanize(s.shift)} shift</span>
                <span className="badge badge-neutral">{humanize(s.hostelType)}</span>
              </div>
            </li>
          ))}
        </ul>
        {pager.pageCount > 1 && (
          <div className="card mt-4">
            <Pagination {...pager} onPage={pager.setPage} noun="staff" />
          </div>
        )}
        </>
      )}

      {!canManage && (
        <p className="mt-6 flex items-center gap-2 text-sm text-ink-3">
          <KeyRound className="h-4 w-4" aria-hidden /> Only wardens can add or remove staff.
        </p>
      )}

      {adding && <RegisterStaff onClose={() => setAdding(false)} onCreated={reload} />}
    </>
  );
}
