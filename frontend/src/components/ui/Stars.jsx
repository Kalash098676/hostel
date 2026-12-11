import { useState } from "react";
import { Star } from "lucide-react";

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** Keyboard-accessible 1–5 rating (radio group). */
export function StarInput({ value, onChange, size = "h-7 w-7", label = "Rating" }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center gap-3">
      <div role="radiogroup" aria-label={label} className="flex gap-0.5" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""} – ${LABELS[n]}`}
            onClick={() => onChange(n)}
            onMouseEnter={() => setHover(n)}
            className="rounded-md p-0.5 transition-transform hover:scale-110"
          >
            <Star className={`${size} ${n <= shown ? "fill-amber-400 text-amber-400" : "fill-transparent text-line-strong"}`} aria-hidden />
          </button>
        ))}
      </div>
      {shown > 0 && <span className="text-sm text-ink-3">{LABELS[shown]}</span>}
    </div>
  );
}

export function StarDisplay({ rating, size = "h-3.5 w-3.5" }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= rating ? "fill-amber-400 text-amber-400" : "fill-transparent text-line-strong"}`} aria-hidden />
      ))}
    </span>
  );
}
