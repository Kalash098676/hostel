import { useState } from "react";
import { useLocation } from "react-router-dom";
import { BedDouble, Building2, CheckCircle2, GraduationCap, Pencil, Sparkles, User } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { Avatar, ErrorState, Field, IconTile, PageHeader, PageLoader, Spinner } from "../../components/ui";
import { BRANCHES, GENDERS, HOSTELS, YEAR_LABEL, humanize } from "../../utils/format";

const PHONE_RE = /^[+\d][\d\s-]{6,18}$/;

function ProfileForm({ profile, email, onSaved, onCancel }) {
  const toast = useToast();
  const { updateUser } = useAuth();
  const [f, setF] = useState({
    name: profile.name || "",
    contactNo: profile.contactNo || "",
    branch: profile.branch || "",
    year: profile.year ? String(profile.year) : "",
    gender: profile.gender || "",
    hostelType: profile.hostelType || "",
    parentContactNo: profile.parentContactNo || "",
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.name.trim()) errs.name = "Enter your name";
    if (f.contactNo && !PHONE_RE.test(f.contactNo.trim())) errs.contactNo = "Enter a valid phone number";
    if (!f.branch) errs.branch = "Choose your branch";
    if (!f.year) errs.year = "Choose your year";
    if (!f.gender) errs.gender = "Choose an option";
    if (!f.hostelType) errs.hostelType = "Choose your hostel";
    if (!f.parentContactNo.trim()) errs.parentContactNo = "A parent or guardian number is required";
    else if (!PHONE_RE.test(f.parentContactNo.trim())) errs.parentContactNo = "Enter a valid phone number";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    setError("");
    try {
      await api.put("/api/student/profile", { ...f, name: f.name.trim(), year: Number(f.year) });
      updateUser({ name: f.name.trim() });
      toast.success("Profile saved");
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your profile"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card mx-auto max-w-3xl" noValidate>
      <div className="space-y-8 p-5 sm:p-6">
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <fieldset className="space-y-4">
          <legend className="section-title mb-4">Personal</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="p-name" error={errors.name}>
              <input id="p-name" className="input" value={f.name} onChange={set("name")} autoComplete="name" aria-invalid={Boolean(errors.name) || undefined} />
            </Field>
            <Field label="Email" htmlFor="p-email" hint="Contact your warden to change your email.">
              <input id="p-email" className="input" value={email} disabled />
            </Field>
            <Field label="Phone" htmlFor="p-phone" error={errors.contactNo}>
              <input id="p-phone" type="tel" className="input" value={f.contactNo} onChange={set("contactNo")} autoComplete="tel" placeholder="98765 43210" aria-invalid={Boolean(errors.contactNo) || undefined} />
            </Field>
            <Field label="Parent / guardian phone" htmlFor="p-parent" error={errors.parentContactNo}>
              <input id="p-parent" type="tel" className="input" value={f.parentContactNo} onChange={set("parentContactNo")} placeholder="Used in emergencies" aria-invalid={Boolean(errors.parentContactNo) || undefined} />
            </Field>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="section-title mb-4">Academic</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Branch" htmlFor="p-branch" error={errors.branch}>
              <select id="p-branch" className="input" value={f.branch} onChange={set("branch")} aria-invalid={Boolean(errors.branch) || undefined}>
                <option value="">Select branch</option>
                {[...new Set([...BRANCHES, f.branch].filter(Boolean))].map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </Field>
            <Field label="Year" htmlFor="p-year" error={errors.year}>
              <select id="p-year" className="input" value={f.year} onChange={set("year")} aria-invalid={Boolean(errors.year) || undefined}>
                <option value="">Select year</option>
                {Object.entries(YEAR_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend className="section-title mb-4">Hostel</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Gender" error={errors.gender}>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Gender">
                {GENDERS.map((g) => (
                  <button key={g.value} type="button" className="choice" aria-pressed={f.gender === g.value} onClick={() => setF({ ...f, gender: g.value })}>
                    {g.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Hostel" error={errors.hostelType}>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Hostel">
                {HOSTELS.map((h) => (
                  <button key={h.value} type="button" className="choice" aria-pressed={f.hostelType === h.value} onClick={() => setF({ ...f, hostelType: h.value })}>
                    <Building2 className="h-4 w-4" aria-hidden /> {h.label}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        </fieldset>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <Spinner />} {saving ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}

function InfoCard({ icon, title, rows }) {
  return (
    <section className="card card-pad">
      <div className="mb-4 flex items-center gap-3">
        <IconTile icon={icon} tone="neutral" />
        <h2 className="section-title">{title}</h2>
      </div>
      <dl className="space-y-3 text-sm">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-ink-3">{k}</dt>
            <dd className="font-medium break-words text-ink">{v || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const location = useLocation();
  const { data: profile, loading, error, reload } = useApi("/api/student/profile");
  const [editing, setEditing] = useState(false);

  if (loading) return <PageLoader />;
  if (error)
    return (
      <>
        <PageHeader title="Profile" />
        <ErrorState message={error} onRetry={reload} />
      </>
    );

  const incomplete = !profile?.profileComplete;
  const showForm = editing || incomplete;

  return (
    <>
      <PageHeader
        title="Profile"
        description={incomplete ? "Complete your profile to be included in room allocation and roommate matching." : "Your personal, academic and hostel details."}
        actions={
          !showForm && (
            <button className="btn btn-secondary" onClick={() => setEditing(true)}>
              <Pencil className="h-4 w-4" /> Edit profile
            </button>
          )
        }
      />

      {incomplete && location.state?.welcome && (
        <div className="mx-auto mb-6 flex max-w-3xl items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-500/30 dark:bg-brand-500/10">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden />
          <p className="text-sm text-brand-900 dark:text-brand-100">
            <span className="font-medium">Welcome to UniNest!</span> Fill in your details below to get started.
          </p>
        </div>
      )}

      {showForm ? (
        <ProfileForm
          profile={profile}
          email={profile.email || user?.email}
          onSaved={() => {
            setEditing(false);
            reload();
          }}
          onCancel={incomplete ? undefined : () => setEditing(false)}
        />
      ) : (
        <>
          <div className="card card-pad mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar name={profile.name} size="h-14 w-14 text-lg" />
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-ink">{profile.name}</h2>
              <p className="truncate text-sm text-ink-3">{profile.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="badge badge-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Profile complete
              </span>
              <span className="badge badge-neutral">
                <BedDouble className="h-3.5 w-3.5" aria-hidden /> {profile.roomId ? `Room ${profile.roomId}` : "No room yet"}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <InfoCard icon={User} title="Personal" rows={[["Name", profile.name], ["Email", profile.email], ["Phone", profile.contactNo], ["Parent / guardian", profile.parentContactNo]]} />
            <InfoCard icon={GraduationCap} title="Academic" rows={[["Branch", profile.branch], ["Year", YEAR_LABEL[profile.year] || profile.year]]} />
            <InfoCard icon={Building2} title="Hostel" rows={[["Hostel", humanize(profile.hostelType)], ["Gender", humanize(profile.gender)], ["Room", profile.roomId || "Not assigned"]]} />
          </div>
        </>
      )}
    </>
  );
}
