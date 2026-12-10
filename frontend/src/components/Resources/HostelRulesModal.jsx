import { useMemo, useState } from "react";
import { ChevronDown, Clock, Download, Home, ShieldAlert, Utensils, Volume2 } from "lucide-react";
import Modal from "../ui/Modal";
import { EmptyState, SearchInput } from "../ui";

const RULES = [
  { id: 1, category: "Curfew & gate", title: "Entry and exit timings", summary: "Gates close at 10:00 PM for all residents.", details: "All residents must be back by 10:00 PM. Night attendance is taken at 9:45 PM. Late entry needs a pre-approved late pass from the warden.", severity: "Strict", icon: Clock },
  { id: 2, category: "Curfew & gate", title: "Night-out passes", summary: "Parent consent and warden approval are required to stay out overnight.", details: "Apply for a night-out pass at least 24 hours in advance. Your parent or guardian will be contacted to confirm.", severity: "Mandatory", icon: Clock },
  { id: 3, category: "Mess & dining", title: "Meal timings and hygiene", summary: "Breakfast 7:30–9:30 AM · Lunch 12:30–2:30 PM · Dinner 7:30–9:30 PM.", details: "Food is served in the dining hall only. Taking utensils or food to rooms is not allowed unless you are unwell and have permission.", severity: "Standard", icon: Utensils },
  { id: 4, category: "Mess & dining", title: "Food waste", summary: "Take only what you will eat.", details: "Repeated food waste leads to a warning from the mess committee.", severity: "Guidance", icon: Utensils },
  { id: 5, category: "Discipline", title: "Quiet hours", summary: "Quiet hours run from 11:00 PM to 6:00 AM.", details: "Loud music, shouting and gatherings in corridors are not allowed during quiet hours.", severity: "Strict", icon: Volume2 },
  { id: 6, category: "Discipline", title: "Alcohol, tobacco and drugs", summary: "Zero tolerance on hostel premises.", details: "Possession or use of prohibited substances leads to immediate disciplinary action, including expulsion from the hostel.", severity: "Strict", icon: ShieldAlert },
  { id: 7, category: "Rooms & premises", title: "Electrical appliances", summary: "High-wattage heaters and induction stoves are not allowed.", details: "Laptops, phone chargers, study lamps and hair dryers are fine. High-load appliances overload circuits and are a fire risk.", severity: "Mandatory", icon: Home },
  { id: 8, category: "Rooms & premises", title: "Room inspections", summary: "Rooms are inspected for cleanliness every week.", details: "Keep your room clean and orderly. Don’t mark or damage walls and fixtures.", severity: "Standard", icon: Home },
  { id: 9, category: "Safety", title: "Anti-ragging", summary: "Ragging in any form is a punishable offence.", details: "Physical, verbal or psychological harassment leads to expulsion and may be reported to the police. Report ragging to your warden or the national anti-ragging helpline 1800-180-5522.", severity: "Strict", icon: ShieldAlert },
];

const CATEGORIES = ["All", ...new Set(RULES.map((r) => r.category))];
const SEVERITY = { Strict: "badge-danger", Mandatory: "badge-warning", Standard: "badge-info", Guidance: "badge-neutral" };

function downloadRulebook() {
  const lines = ["UniNest — Hostel rules", "=".repeat(24), ""];
  for (const cat of CATEGORIES.slice(1)) {
    lines.push(cat.toUpperCase(), "");
    for (const r of RULES.filter((x) => x.category === cat)) {
      lines.push(`• ${r.title} [${r.severity}]`, `  ${r.summary}`, `  ${r.details}`, "");
    }
  }
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "UniNest-hostel-rules.txt" });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function HostelRulesModal({ isOpen, onClose }) {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);

  const rules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RULES.filter(
      (r) => (category === "All" || r.category === category) && (!q || `${r.title} ${r.summary} ${r.details}`.toLowerCase().includes(q))
    );
  }, [category, query]);

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Hostel rules"
      description="The code of conduct for all residents."
      size="lg"
      footer={
        <button className="btn btn-secondary" onClick={downloadRulebook}>
          <Download className="h-4 w-4" /> Download rules
        </button>
      }
    >
      <SearchInput value={query} onChange={setQuery} placeholder="Search rules, e.g. curfew, heater" />
      <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {CATEGORIES.map((c) => (
          <button key={c} className="choice shrink-0 px-3 py-1.5 text-xs" aria-pressed={category === c} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>

      {rules.length === 0 ? (
        <EmptyState compact title="No matching rules" description={`Nothing matches “${query}”.`} />
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
          {rules.map(({ id, title, summary, details, severity, icon: Icon }) => {
            const expanded = open === id;
            return (
              <li key={id}>
                <button
                  className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-surface-2/60"
                  onClick={() => setOpen(expanded ? null : id)}
                  aria-expanded={expanded}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-2">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink">{title}</span>
                      <span className={`badge ${SEVERITY[severity]}`}>{severity}</span>
                    </span>
                    <span className="mt-0.5 block text-sm text-ink-3">{summary}</span>
                    {expanded && <span className="mt-2 block animate-fade-in text-sm leading-relaxed text-ink-2">{details}</span>}
                  </span>
                  <ChevronDown className={`mt-1 h-4 w-4 shrink-0 text-ink-3 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
