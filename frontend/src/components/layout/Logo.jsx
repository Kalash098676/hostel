import { Link } from "react-router-dom";

export default function Logo({ to = "/", tag, className = "" }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2.5 rounded-lg ${className}`} aria-label="UniNest home">
      <img src="/logo-128.jpg" alt="" width="32" height="32" className="h-8 w-8 rounded-lg object-cover ring-1 ring-line" />
      <span className="text-[17px] font-semibold tracking-tight text-ink">
        Uni<span className="text-brand-600 dark:text-brand-300">Nest</span>
      </span>
      {tag && <span className="badge badge-brand ml-0.5 text-[10px] uppercase">{tag}</span>}
    </Link>
  );
}
