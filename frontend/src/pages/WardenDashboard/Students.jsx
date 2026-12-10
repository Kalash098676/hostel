import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { BadgeCheck, Download, Eye, Pencil, Trash2, UserPlus, Users } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { usePagination } from "../../hooks/usePagination";
import { useToast } from "../../hooks/useToast";
import Modal from "../../components/ui/Modal";
import {
  Avatar, EmptyState, ErrorState, Field, PageHeader, Pagination, SearchInput, SkeletonRows, Spinner, StatCard, StatusBadge,
} from "../../components/ui";
import { BRANCHES, GENDERS, HOSTELS, YEAR_LABEL, downloadCsv, formatDate, humanize, isWarden } from "../../utils/format";

const EMPTY = { name: "", email: "", password: "", contactNo: "", branch: "Computer Science", year: "1", gender: "MALE", hostelType: "BOYS_HOSTEL", parentContactNo: "", roomId: "" };

function StudentForm({ open, onClose, student, onSaved }) {
  const toast = useToast();
  const { user } = useAuth();
  const canResetPassword = isWarden(user);
  const editing = Boolean(student);
  const [f, setF] = useState(() =>
    student
      ? {
          ...EMPTY,
          name: student.name,
          email: student.email,
          contactNo: student.contactNo === "N/A" ? "" : student.contactNo,
          branch: student.branch === "N/A" ? "Computer Science" : student.branch,
          year: String(student.year === "N/A" ? 1 : student.year),
          gender: student.gender === "N/A" ? "MALE" : student.gender,
          hostelType: student.hostelType,
          parentContactNo: student.parentContactNo === "N/A" ? "" : student.parentContactNo,
          roomId: student.room === "Not Assigned" ? "" : student.room,
        }
      : EMPTY
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim() || !f.email.trim() || (!editing && f.password.length < 6)) {
      setError(editing ? "Name and email are required." : "Name, email and a password of at least 6 characters are required.");
      return;
    }
    if (editing && f.password && f.password.length < 6) {
      setError("A new password must be at least 6 characters.");
      return;
    }
    setSaving(true);
    setError("");
    const body = { ...f, year: Number(f.year), roomId: f.roomId.trim() || "Not Assigned" };
    try {
      if (editing) {
        if (!f.password) delete body.password;
        await api.put(`/api/warden/student/${student.id}`, body);
        toast.success(f.password ? `${f.name} updated — new password set` : `${f.name} updated`);
      } else {
        await api.post("/api/warden/register-student", body);
        toast.success(`${f.name} added`);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save the student"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? `Edit ${student.name}` : "Add a student"}
      description={editing ? undefined : "Creates a verified student account they can log in with."}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" form="student-form" disabled={saving}>
            {saving && <Spinner />} {editing ? "Save changes" : "Add student"}
          </button>
        </>
      }
    >
      <form id="student-form" onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="s-name">
            <input id="s-name" className="input" value={f.name} onChange={set("name")} required />
          </Field>
          <Field label="Email" htmlFor="s-email">
            <input id="s-email" type="email" className="input" value={f.email} onChange={set("email")} required />
          </Field>
          {!editing ? (
            <Field label="Temporary password" htmlFor="s-pass" hint="At least 6 characters. Share it with the student.">
              <input id="s-pass" className="input" value={f.password} onChange={set("password")} autoComplete="new-password" required />
            </Field>
          ) : (
            canResetPassword && (
              <Field label="Reset password (optional)" htmlFor="s-pass" hint="Leave blank to keep the current one.">
                <input id="s-pass" className="input" value={f.password} onChange={set("password")} autoComplete="new-password" placeholder="New password" />
              </Field>
            )
          )}
          <Field label="Phone" htmlFor="s-phone">
            <input id="s-phone" type="tel" className="input" value={f.contactNo} onChange={set("contactNo")} />
          </Field>
          <Field label="Parent / guardian phone" htmlFor="s-parent">
            <input id="s-parent" type="tel" className="input" value={f.parentContactNo} onChange={set("parentContactNo")} />
          </Field>
          <Field label="Branch" htmlFor="s-branch">
            <select id="s-branch" className="input" value={f.branch} onChange={set("branch")}>
              {[...new Set([...BRANCHES, f.branch])].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </Field>
          <Field label="Year" htmlFor="s-year">
            <select id="s-year" className="input" value={f.year} onChange={set("year")}>
              {Object.entries(YEAR_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Gender" htmlFor="s-gender">
            <select id="s-gender" className="input" value={f.gender} onChange={set("gender")}>
              {GENDERS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Hostel" htmlFor="s-hostel">
            <select id="s-hostel" className="input" value={f.hostelType} onChange={set("hostelType")}>
              {HOSTELS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Room (optional)" htmlFor="s-room" hint="Must be an existing room with a free bed.">
            <input id="s-room" className="input" value={f.roomId} onChange={set("roomId")} placeholder="e.g. A-101" />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

function StudentDetail({ id, onClose }) {
  const { data, loading, error } = useApi(id ? `/api/warden/student/${id}` : null);
  const u = data?.user;
  const p = data?.profile;
  const pref = data?.preference;
  const rows = (pairs) => (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
      {pairs.map(([k, v]) => (
        <div key={k}>
          <dt className="text-ink-3">{k}</dt>
          <dd className="font-medium break-words text-ink">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );

  if (!id) return null;

  return (
    <Modal open onClose={onClose} title="Student details" size="lg">
      {loading || (!data && !error) ? (
        <SkeletonRows rows={4} />
      ) : error ? (
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Avatar name={u.name} size="h-12 w-12 text-base" />
            <div className="min-w-0">
              <p className="font-semibold text-ink">{u.name}</p>
              <p className="truncate text-sm text-ink-3">{u.email}</p>
            </div>
            <span className="ml-auto">
              <StatusBadge status={p?.profileComplete ? "VERIFIED" : "PENDING"} />
            </span>
          </div>
          <section>
            <h3 className="eyebrow mb-3">Profile</h3>
            {rows([
              ["Phone", u.contactNo],
              ["Parent / guardian", p?.parentContactNo],
              ["Branch", p?.branch],
              ["Year", YEAR_LABEL[p?.year]],
              ["Gender", humanize(p?.gender)],
              ["Hostel", humanize(p?.hostelType)],
              ["Room", p?.roomId],
              ["Joined", formatDate(u.createdAt)],
            ])}
          </section>
          <section>
            <h3 className="eyebrow mb-3">Roommate preferences</h3>
            {pref ? (
              rows([
                ["Schedule", humanize(pref.scheduleType)],
                ["Cleanliness", humanize(pref.cleanlinessLevel)],
                ["Noise", humanize(pref.noisePreference)],
                ["Study", humanize(pref.studyPreference)],
                ["Allergy", humanize(pref.allergy)],
                ["Temperature", humanize(pref.roomTempPreference)],
              ])
            ) : (
              <p className="text-sm text-ink-3">Not filled in yet.</p>
            )}
          </section>
          <section>
            <h3 className="eyebrow mb-3">Activity</h3>
            {rows([
              ["Roommate group", data.match ? `${data.match.students.length} people · ${humanize(data.match.status)}` : "Not matched"],
              ["Complaints filed", String(data.stats.complaints)],
              ["Visitor passes", String(data.stats.visitorPasses)],
            ])}
          </section>
        </div>
      )}
    </Modal>
  );
}

export default function Students() {
  const toast = useToast();
  const { user } = useAuth();
  const location = useLocation();
  const { data, loading, error, reload, setData } = useApi("/api/warden/all-students", []);
  const [q, setQ] = useState("");
  const [hostel, setHostel] = useState("");
  const [status, setStatus] = useState("");
  const [year, setYear] = useState("");
  const [form, setForm] = useState(location.state?.create ? { student: null } : null);
  const [detailId, setDetailId] = useState(null);
  const [busy, setBusy] = useState(null);

  const students = useMemo(() => data || [], [data]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return students.filter(
      (x) =>
        (!s || x.name.toLowerCase().includes(s) || x.email.toLowerCase().includes(s) || String(x.room).toLowerCase().includes(s)) &&
        (!hostel || x.hostelType === hostel) &&
        (!status || x.status === status) &&
        (!year || String(x.year) === year)
    );
  }, [students, q, hostel, status, year]);
  const pager = usePagination(filtered, 20);

  const verified = students.filter((s) => s.status === "VERIFIED").length;

  const toggleVerify = async (s) => {
    const next = s.status === "VERIFIED" ? "PENDING" : "VERIFIED";
    setBusy(s.id);
    try {
      await api.put(`/api/warden/student/${s.id}/verify`, { status: next });
      setData((list) => list.map((x) => (x.id === s.id ? { ...x, status: next, profileComplete: next === "VERIFIED" } : x)));
      toast.success(`${s.name} marked ${next === "VERIFIED" ? "verified" : "pending"}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the status"));
    } finally {
      setBusy(null);
    }
  };

  const remove = async (s) => {
    const ok = await toast.confirm({
      title: `Delete ${s.name}?`,
      message: "This permanently removes the student’s account, profile, preferences, complaints, feedback and visitor passes, and frees their bed.",
      confirmLabel: "Delete student",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(s.id);
    try {
      await api.delete(`/api/warden/student/${s.id}`);
      setData((list) => list.filter((x) => x.id !== s.id));
      toast.success(`${s.name} deleted`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the student"));
    } finally {
      setBusy(null);
    }
  };

  const exportCsv = () =>
    downloadCsv(`students-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Name", "Email", "Phone", "Branch", "Year", "Gender", "Hostel", "Room", "Status", "Registered"],
      ...filtered.map((s) => [s.name, s.email, s.contactNo, s.branch, s.year, s.gender, humanize(s.hostelType), s.room, s.status, s.registrationDate]),
    ]);

  const filterSelect = (label, value, onChange, options) => (
    <select className="input sm:w-40" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      <option value="">{label}</option>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <PageHeader
        title="Students"
        description="Everyone living in the hostel."
        actions={
          <>
            <button className="btn btn-secondary" onClick={exportCsv} disabled={!filtered.length}>
              <Download className="h-4 w-4" /> Export
            </button>
            <button className="btn btn-primary" onClick={() => setForm({ student: null })}>
              <UserPlus className="h-4 w-4" /> Add student
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard icon={Users} label="Total students" value={students.length.toLocaleString()} loading={loading} />
        <StatCard icon={BadgeCheck} tone="success" label="Verified" value={verified.toLocaleString()} loading={loading} />
        <StatCard icon={Users} tone="warning" label="Pending verification" value={(students.length - verified).toLocaleString()} loading={loading} />
      </div>

      <section className="card mt-6 overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-line p-4 lg:flex-row lg:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search name, email or room" className="lg:max-w-xs lg:flex-1" />
          <div className="grid grid-cols-2 gap-2 sm:flex">
            {filterSelect("All hostels", hostel, setHostel, HOSTELS.map((h) => [h.value, h.label]))}
            {filterSelect("Any status", status, setStatus, [["VERIFIED", "Verified"], ["PENDING", "Pending"]])}
            {filterSelect("Any year", year, setYear, Object.entries(YEAR_LABEL))}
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
          <EmptyState icon={Users} title={students.length ? "No students match these filters" : "No students yet"} description={students.length ? "Try a different search or clear the filters." : "Add your first student to get started."} />
        ) : (
          <>
            <div className="relative overflow-x-auto">
              <table className="table min-w-[760px]">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Branch · Year</th>
                    <th>Hostel</th>
                    <th>Room</th>
                    <th>Status</th>
                    <th className="text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pager.pageItems.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar name={s.name} size="h-8 w-8 text-xs" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{s.name}</p>
                            <p className="truncate text-xs text-ink-3">{s.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        {s.branch}
                        <span className="block text-xs text-ink-3">{YEAR_LABEL[s.year] || "—"}</span>
                      </td>
                      <td>{humanize(s.hostelType)}</td>
                      <td className="tabular-nums">{s.room === "Not Assigned" ? <span className="text-ink-3">—</span> : s.room}</td>
                      <td>
                        <StatusBadge status={s.status} />
                      </td>
                      <td>
                        <div className="flex justify-end gap-0.5">
                          <button className="icon-btn h-8 w-8" onClick={() => setDetailId(s.id)} aria-label={`View ${s.name}`} title="View">
                            <Eye className="h-4 w-4" />
                          </button>
                          <button className="icon-btn h-8 w-8" onClick={() => setForm({ student: s })} aria-label={`Edit ${s.name}`} title="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            className="icon-btn h-8 w-8"
                            onClick={() => toggleVerify(s)}
                            disabled={busy === s.id}
                            aria-label={s.status === "VERIFIED" ? `Mark ${s.name} as pending` : `Verify ${s.name}`}
                            title={s.status === "VERIFIED" ? "Mark pending" : "Verify"}
                          >
                            <BadgeCheck className={`h-4 w-4 ${s.status === "VERIFIED" ? "text-emerald-600 dark:text-emerald-400" : ""}`} />
                          </button>
                          {isWarden(user) && (
                            <button
                              className="icon-btn h-8 w-8 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                              onClick={() => remove(s)}
                              disabled={busy === s.id}
                              aria-label={`Delete ${s.name}`}
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pager} onPage={pager.setPage} noun="students" />
          </>
        )}
      </section>

      {form && <StudentForm open onClose={() => setForm(null)} student={form.student} onSaved={reload} />}
      <StudentDetail id={detailId} onClose={() => setDetailId(null)} />
    </>
  );
}
