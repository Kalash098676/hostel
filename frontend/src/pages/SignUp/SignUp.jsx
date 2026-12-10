import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useAuth } from "../../hooks/useAuth";
import { homeFor } from "../../utils/format";
import AuthLayout, { PasswordInput } from "../../components/layout/AuthLayout";
import { Field, Spinner } from "../../components/ui";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f) {
  const errors = {};
  if (!f.name.trim()) errors.name = "Enter your full name";
  if (!EMAIL_RE.test(f.email.trim())) errors.email = "Enter a valid email address";
  if (f.password.length < 6) errors.password = "Use at least 6 characters";
  if (f.contactNo && !/^[+\d][\d\s-]{6,18}$/.test(f.contactNo.trim())) errors.contactNo = "Enter a valid phone number";
  return errors;
}

export default function SignUp() {
  const { user, login } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", contactNo: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);

  // New accounts land on their profile (with a welcome note) to finish setting up;
  // anyone already signed in just goes to their dashboard.
  if (user) {
    return registered
      ? <Navigate to="/student-dashboard/profile" replace state={{ welcome: true }} />
      : <Navigate to={homeFor(user.role)} replace />;
  }

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: undefined });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/register", {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        contactNo: form.contactNo.trim(),
      });
      setRegistered(true);
      login(data); // re-renders into the <Navigate> above
    } catch (err) {
      setError(getErrorMessage(err, "Sign up failed"));
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="For students. Wardens and staff get accounts from their administrator."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-brand-600 hover:underline dark:text-brand-300">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </div>
        )}
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <input id="name" className="input" autoComplete="name" placeholder="Aarav Sharma" value={form.name} onChange={set("name")} aria-invalid={Boolean(errors.name) || undefined} required />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input id="email" type="email" className="input" autoComplete="email" placeholder="you@college.edu" value={form.email} onChange={set("email")} aria-invalid={Boolean(errors.email) || undefined} required />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password} hint="At least 6 characters.">
          <PasswordInput id="password" autoComplete="new-password" placeholder="Create a password" value={form.password} onChange={set("password")} invalid={Boolean(errors.password)} />
        </Field>
        <Field label="Phone (optional)" htmlFor="contactNo" error={errors.contactNo}>
          <input id="contactNo" type="tel" className="input" autoComplete="tel" placeholder="98765 43210" value={form.contactNo} onChange={set("contactNo")} aria-invalid={Boolean(errors.contactNo) || undefined} />
        </Field>
        <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
          {loading && <Spinner />} {loading ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}
