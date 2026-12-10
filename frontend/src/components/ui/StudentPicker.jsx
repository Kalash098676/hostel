import { useId, useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Avatar } from "./index";

/**
 * Searchable student combobox — replaces native <select>s that listed thousands
 * of students. Shows at most 8 matches for the typed name, email or room.
 * `students`: [{ id, name, email, room }]
 */
export default function StudentPicker({ students = [], value, onChange, placeholder = "Search by name, email or room…", loading, id, filter }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef(null);

  const selected = useMemo(() => students.find((s) => String(s.id) === String(value)), [students, value]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = filter ? students.filter(filter) : students;
    if (!q) return pool.slice(0, 8);
    return pool
      .filter((s) => s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q) || String(s.room || "").toLowerCase().includes(q))
      .slice(0, 8);
  }, [students, query, filter]);

  const choose = (s) => {
    onChange(s.id);
    setQuery("");
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, matches.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && open && matches[active]) {
      e.preventDefault();
      choose(matches[active]);
    } else if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
    }
  };

  if (selected && !open) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-line-strong bg-surface px-3 py-2 shadow-sm">
        <Avatar name={selected.name} size="h-7 w-7 text-xs" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{selected.name}</p>
          <p className="truncate text-xs text-ink-3">
            {selected.email}
            {selected.room && selected.room !== "Not Assigned" ? ` · Room ${selected.room}` : ""}
          </p>
        </div>
        <button
          type="button"
          className="icon-btn h-7 w-7"
          aria-label={`Clear selected student ${selected.name}`}
          onClick={() => {
            onChange("");
            setOpen(true);
            setTimeout(() => inputRef.current?.focus(), 0);
          }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        className="input pr-9"
        placeholder={loading ? "Loading students…" : placeholder}
        disabled={loading}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
      />
      <ChevronsUpDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-[var(--shadow-pop)]"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-ink-3">No students match “{query}”</li>
          ) : (
            matches.map((s, i) => (
              <li
                key={s.id}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 ${i === active ? "bg-surface-2" : ""}`}
              >
                <Avatar name={s.name} size="h-7 w-7 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">{s.name}</p>
                  <p className="truncate text-xs text-ink-3">
                    {s.email}
                    {s.room && s.room !== "Not Assigned" ? ` · Room ${s.room}` : ""}
                  </p>
                </div>
                {String(s.id) === String(value) && <Check className="h-4 w-4 text-brand-600" aria-hidden />}
              </li>
            ))
          )}
          {!query && students.length > 8 && (
            <li className="px-3 pt-1.5 pb-1 text-xs text-ink-3">Type to search all {students.length.toLocaleString()} students</li>
          )}
        </ul>
      )}
    </div>
  );
}
