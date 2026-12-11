import { useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import Logo from "./Logo";

const POINTS = ["Compatible roommates, matched on how you live", "Complaints tracked from report to resolution", "Visitor passes, mess menu and announcements in one place"];

/** Split-screen frame for the log in / sign up pages. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-950 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_20%_0%,var(--color-brand-700),transparent)] opacity-70" aria-hidden />
        <div className="relative flex items-center gap-2.5">
          <img src="/logo-128.jpg" alt="" width="32" height="32" className="h-8 w-8 rounded-lg" />
          <span className="text-[17px] font-semibold">
            Uni<span className="text-brand-300">Nest</span>
          </span>
        </div>
        <div className="relative my-auto max-w-md">
          <h2 className="text-3xl leading-tight font-semibold">Hostel life, organised.</h2>
          <p className="mt-3 text-brand-100">One home for students, wardens and staff.</p>
          <ul className="mt-8 space-y-3.5">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-sm text-brand-50">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10">
                  <Check className="h-3.5 w-3.5" aria-hidden />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-brand-200">© {new Date().getFullYear()} UniNest</p>
      </aside>

      <main className="flex flex-col px-4 py-6 sm:px-6">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-2xl font-semibold text-ink">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-ink-3">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-ink-3">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

export function PasswordInput({ id, value, onChange, autoComplete, placeholder, invalid }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        className="input pr-10"
        required
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute top-1/2 right-1 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 hover:text-ink"
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
