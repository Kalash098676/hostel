import { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, Mail, Pencil, Phone, Building2, ShieldCheck } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { Avatar, ErrorState, Field, PageHeader, PageLoader, Spinner } from "../../components/ui";
import { HOSTELS, humanize } from "../../utils/format";

function EditProfile({ profile, onCancel, onSaved }) {
  const toast = useToast();
  const { updateUser } = useAuth();
  const [f, setF] = useState({ name: profile.name || "", email: profile.email || "", contactNo: profile.contactNo || "", hostelType: profile.hostelType || "BOYS_HOSTEL" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim() || !f.email.trim()) return setError("Name and email are required.");
    if (f.contactNo && !/^[+\d][\d\s-]{6,}$/.test(f.contactNo.trim())) return setError("Enter a valid phone number.");
    setSaving(true);
    setError("");
    try {
      const body = { ...f, name: f.name.trim(), email: f.email.trim().toLowerCase(), contactNo: f.contactNo.trim() };
      await api.put("/api/warden/update-profile", body);
      updateUser({ name: body.name, email: body.email });
      toast.success("Profile updated");
      onSaved({ ...profile, ...body });
    } catch (err) {
      setError(getErrorMessage(err, "Could not update your profile"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card card-pad max-w-2xl space-y-4" noValidate>
      <h2 className="section-title">Edit profile</h2>
      {error && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="wp-name">
          <input id="wp-name" className="input" value={f.name} onChange={set("name")} autoComplete="name" />
        </Field>
        <Field label="Email" htmlFor="wp-email">
          <input id="wp-email" type="email" className="input" value={f.email} onChange={set("email")} autoComplete="email" />
        </Field>
        <Field label="Phone" htmlFor="wp-phone">
          <input id="wp-phone" type="tel" className="input" value={f.contactNo} onChange={set("contactNo")} autoComplete="tel" />
        </Field>
        <Field label="Hostel" htmlFor="wp-hostel">
          <select id="wp-hostel" className="input" value={f.hostelType} onChange={set("hostelType")}>
            {HOSTELS.map((h) => (
              <option key={h.value} value={h.value}>
                {h.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <Spinner />} Save changes
        </button>
      </div>
    </form>
  );
}

export default function WardenProfile() {
  const { data: profile, loading, error, reload, setData } = useApi("/api/warden/profile", null);
  const [editing, setEditing] = useState(false);

  if (loading) return <PageLoader />;
  if (error || !profile)
    return (
      <>
        <PageHeader title="Profile" />
        <ErrorState message={error || "Profile not found"} onRetry={reload} />
      </>
    );

  return (
    <>
      <PageHeader title="Profile" description="Your account details." />
      {editing ? (
        <EditProfile
          profile={profile}
          onCancel={() => setEditing(false)}
          onSaved={(p) => {
            setData(p);
            setEditing(false);
          }}
        />
      ) : (
        <div className="grid max-w-4xl gap-6 lg:grid-cols-3">
          <section className="card card-pad flex flex-col items-center text-center lg:col-span-1">
            <Avatar name={profile.name} size="h-20 w-20 text-2xl" />
            <h2 className="mt-4 text-lg font-semibold text-ink">{profile.name}</h2>
            <span className="badge badge-brand mt-2">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> {profile.role === "ROLE_WARDEN" ? "Warden" : "Staff"}
            </span>
            <div className="mt-6 flex w-full flex-col gap-2">
              <button className="btn btn-primary" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4" /> Edit profile
              </button>
              <Link to="/warden-dashboard/settings" className="btn btn-secondary">
                <KeyRound className="h-4 w-4" /> Change password
              </Link>
            </div>
          </section>
          <section className="card card-pad lg:col-span-2">
            <h2 className="section-title mb-4">Details</h2>
            <dl className="divide-y divide-line">
              {[
                [Mail, "Email", profile.email],
                [Phone, "Phone", profile.contactNo || "Not added"],
                [Building2, "Hostel", humanize(profile.hostelType)],
              ].map(([Icon, k, v]) => (
                <div key={k} className="flex items-center gap-3 py-3">
                  <Icon className="h-4 w-4 shrink-0 text-ink-3" aria-hidden />
                  <dt className="w-20 shrink-0 text-sm text-ink-3">{k}</dt>
                  <dd className="min-w-0 truncate text-sm font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}
    </>
  );
}
