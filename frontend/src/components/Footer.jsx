import { Link } from "react-router-dom";
import Logo from "./layout/Logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "How it works", href: "#how-it-works" },
      { label: "About", href: "#about" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Student sign up", to: "/signup" },
      { label: "Student log in", to: "/login" },
      { label: "Warden & staff log in", to: "/login" },
    ],
  },
  {
    title: "Modules",
    links: [
      { label: "Roommate matching", href: "#features" },
      { label: "Complaint tracking", href: "#features" },
      { label: "Visitor passes", href: "#features" },
      { label: "Mess menu & feedback", href: "#features" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-sm leading-relaxed text-ink-3">
              Hostel management for students, wardens and staff — roommates, rooms, complaints and more in one place.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-ink">{col.title}</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.to ? (
                      <Link to={l.to} className="text-ink-3 transition-colors hover:text-ink">
                        {l.label}
                      </Link>
                    ) : (
                      <a href={l.href} className="text-ink-3 transition-colors hover:text-ink">
                        {l.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-line pt-6 text-xs text-ink-3">© {new Date().getFullYear()} UniNest. All rights reserved.</div>
      </div>
    </footer>
  );
}
