import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useAuth } from "../../hooks/useAuth";
import { homeFor } from "../../utils/format";
import AuthLayout, { PasswordInput } from "../../components/layout/AuthLayout";
import { Field, Spinner } from "../../components/ui";

export default function Login() {
  const location = useLocation();
  const { user, login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Signed in (already, or by the submit below): go back to the page that sent
  // them here if it belongs to their dashboard, else to their dashboard home.
  if (user) {
    const from = location.state?.from;
    const home = homeFor(user.role);
    return <Navigate to={from && from.startsWith(home) ? from : home} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.email.trim() || !form.password) {
      setError("Enter your email and password");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/login", { email: form.email.trim(), password: form.password });
      login(data); // re-renders into the <Navigate> above
    } catch (err) {
      setError(getErrorMessage(err, "Login failed"));
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to your hostel dashboard."
      footer={
        <>
          New to UniNest?{" "}
          <Link to="/signup" className="font-medium text-brand-600 hover:underline dark:text-brand-300">
            Create a student account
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
        <Field label="Email" htmlFor="email">
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@college.edu"
            className="input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            aria-invalid={Boolean(error) || undefined}
            required
          />
        </Field>
        <Field label="Password" htmlFor="password" hint="Forgot it? Ask your warden to reset it.">
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            invalid={Boolean(error)}
          />
        </Field>
        <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
          {loading && <Spinner />} {loading ? "Logging in…" : "Log in"}
        </button>
      </form>

      {import.meta.env.DEV && (
        <div className="mt-6 rounded-lg border border-dashed border-line-strong p-3 text-xs text-ink-3">
          <p className="font-medium text-ink-2">Development login</p>
          <p className="mt-1">
            Warden: <code className="text-ink">admin@uninest.com</code> / <code className="text-ink">Admin@123456</code>
          </p>
        </div>
      )}
    </AuthLayout>
  );
}
