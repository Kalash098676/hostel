import { useState } from "react";
import { KeyRound, Moon, Sun } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useTheme } from "../../hooks/useTheme";
import { useToast } from "../../hooks/useToast";
import { PasswordInput } from "../../components/layout/AuthLayout";
import { Field, IconTile, PageHeader, Spinner } from "../../components/ui";

function ChangePassword() {
  const toast = useToast();
  const [f, setF] = useState({ oldPassword: "", newPassword: "", confirm: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.oldPassword || !f.newPassword) return setError("Fill in your current and new password.");
    if (f.newPassword.length < 6) return setError("The new password must be at least 6 characters.");
    if (f.newPassword !== f.confirm) return setError("The new passwords don’t match.");
    if (f.newPassword === f.oldPassword) return setError("Choose a password different from your current one.");
    setSaving(true);
    setError("");
    try {
      await api.put("/api/warden/update-profile/update-password", { oldPassword: f.oldPassword, newPassword: f.newPassword });
      setF({ oldPassword: "", newPassword: "", confirm: "" });
      toast.success("Password updated");
    } catch (err) {
      setError(getErrorMessage(err, "Could not update your password"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card card-pad space-y-4" noValidate>
      <div className="flex items-center gap-3">
        <IconTile icon={KeyRound} tone="warning" />
        <div>
          <h2 className="section-title">Password</h2>
          <p className="text-sm text-ink-3">Use at least 6 characters.</p>
        </div>
      </div>
      {error && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
          {error}
        </p>
      )}
      <Field label="Current password" htmlFor="pw-old">
        <PasswordInput id="pw-old" value={f.oldPassword} onChange={set("oldPassword")} autoComplete="current-password" />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="New password" htmlFor="pw-new">
          <PasswordInput id="pw-new" value={f.newPassword} onChange={set("newPassword")} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" htmlFor="pw-confirm">
          <PasswordInput id="pw-confirm" value={f.confirm} onChange={set("confirm")} autoComplete="new-password" invalid={!!f.confirm && f.confirm !== f.newPassword} />
        </Field>
      </div>
      <div className="flex justify-end">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <Spinner />} Update password
        </button>
      </div>
    </form>
  );
}

export default function WardenSettings() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <>
      <PageHeader title="Settings" description="Security and appearance preferences for your account." />
      <div className="max-w-2xl space-y-6">
        <section className="card card-pad">
          <div className="flex items-center gap-3">
            <IconTile icon={isDark ? Moon : Sun} tone="brand" />
            <div className="flex-1">
              <h2 className="section-title">Appearance</h2>
              <p className="text-sm text-ink-3">Saved on this device.</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label="Theme">
            {[
              [false, "Light", Sun],
              [true, "Dark", Moon],
            ].map(([dark, label, Icon]) => (
              <button key={label} type="button" className="choice gap-2 py-3 text-sm" aria-pressed={isDark === dark} onClick={() => isDark !== dark && toggleTheme()}>
                <Icon className="h-4 w-4" aria-hidden /> {label}
              </button>
            ))}
          </div>
        </section>
        <ChangePassword />
      </div>
    </>
  );
}
