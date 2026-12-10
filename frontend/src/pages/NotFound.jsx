import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { homeFor } from "../utils/format";
import Logo from "../components/layout/Logo";

export default function NotFound() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-6">
        <Logo />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
          <Compass className="h-7 w-7" aria-hidden />
        </span>
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">This page doesn’t exist</h1>
        <p className="mt-2 max-w-md text-sm text-ink-3">The link may be broken, or the page may have moved.</p>
        <Link to={user ? homeFor(user.role) : "/"} className="btn btn-primary mt-6">
          <ArrowLeft className="h-4 w-4" /> {user ? "Back to dashboard" : "Back to home"}
        </Link>
      </main>
    </div>
  );
}
