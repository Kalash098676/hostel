import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useTheme } from "../../hooks/useTheme";
import { Avatar } from "../ui";
import Logo from "./Logo";

const ROLE_LABEL = { ROLE_WARDEN: "Warden", ROLE_STAFF: "Staff", ROLE_STUDENT: "Student" };

function NavList({ sections, onNavigate }) {
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main">
      {sections.map((section) => (
        <div key={section.title || "main"}>
          {section.title && <p className="eyebrow mb-1.5 px-3">{section.title}</p>}
          <ul className="space-y-0.5">
            {section.items.map(({ label, icon: Icon, path, end }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200"
                        : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-4 w-4 shrink-0 ${isActive ? "text-brand-600 dark:text-brand-300" : "text-ink-3 group-hover:text-ink-2"}`}
                        aria-hidden
                      />
                      {label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ profilePath, onNavigate }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <div className="space-y-1 border-t border-line p-3">
      <button onClick={toggleTheme} className="btn btn-ghost w-full justify-start px-3" aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}>
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        {isDark ? "Light mode" : "Dark mode"}
      </button>
      <div className="flex items-center gap-2 rounded-lg p-2">
        <NavLink to={profilePath} onClick={onNavigate} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md">
          <Avatar name={user?.name || user?.email} size="h-8 w-8 text-xs" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{user?.name || user?.email?.split("@")[0]}</p>
            <p className="truncate text-xs text-ink-3">{ROLE_LABEL[user?.role] || "Member"}</p>
          </div>
        </NavLink>
        <button
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
          className="icon-btn hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/**
 * Shared dashboard layout: fixed sidebar on desktop; on smaller screens a top bar
 * whose menu button opens the same navigation as a drawer, so every page stays
 * reachable at every width.
 */
export default function AppShell({ sections, homePath, profilePath, tag }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const location = useLocation();

  // Close the drawer on Escape; lock page scroll while it is open
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  // Start each page at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const close = () => setDrawerOpen(false);

  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] btn btn-primary">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center border-b border-line px-5">
          <Logo to={homePath} tag={tag} />
        </div>
        <NavList sections={sections} />
        <SidebarFooter profilePath={profilePath} />
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-surface/90 px-3 backdrop-blur lg:hidden">
        <button className="icon-btn" onClick={() => setDrawerOpen(true)} aria-label="Open navigation menu" aria-expanded={drawerOpen}>
          <Menu className="h-5 w-5" />
        </button>
        <Logo to={homePath} />
        <div className="ml-auto flex items-center gap-1">
          <button onClick={toggleTheme} className="icon-btn" aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}>
            {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>
          <NavLink to={profilePath} className="rounded-full" aria-label="Your profile">
            <Avatar name={user?.name || user?.email} size="h-8 w-8 text-xs" />
          </NavLink>
        </div>
      </header>

      {/* Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 animate-fade-in bg-slate-950/50" onClick={close} aria-hidden />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-slide-in flex-col border-r border-line bg-surface shadow-[var(--shadow-pop)]">
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <Logo to={homePath} tag={tag} />
              <button className="icon-btn" onClick={close} aria-label="Close navigation menu" autoFocus>
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavList sections={sections} onNavigate={close} />
            <SidebarFooter profilePath={profilePath} onNavigate={close} />
          </aside>
        </div>
      )}

      <main id="main" className="lg:pl-64">
        <div className="page">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
