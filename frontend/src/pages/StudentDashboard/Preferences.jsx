import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BedDouble, BookOpen, Brush, CheckCircle2, Clock, Moon, Pencil, Repeat, ShieldAlert, SlidersHorizontal, Sparkles, Sun,
  Thermometer, User, Users, Volume1, Volume2, VolumeX,
} from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import { EmptyState, ErrorState, IconTile, PageHeader, PageLoader, Spinner } from "../../components/ui";

/** Every question, its options and the copy shown on the summary cards. */
const QUESTIONS = [
  {
    key: "scheduleType", label: "Daily schedule", icon: Clock,
    options: [
      { value: "MORNING_PERSON", label: "Morning person", icon: Sun, desc: "Up early, asleep early." },
      { value: "NIGHT_PERSON", label: "Night owl", icon: Moon, desc: "Most active late at night." },
      { value: "FLEXIBLE", label: "Flexible", icon: Repeat, desc: "Adapts to any schedule." },
    ],
  },
  {
    key: "cleanlinessLevel", label: "Cleanliness", icon: Brush,
    options: [
      { value: "HIGH", label: "Spotless", desc: "Tidies up every day." },
      { value: "MEDIUM", label: "Tidy enough", desc: "Keeps things reasonably clean." },
      { value: "LOW", label: "Relaxed", desc: "Not too particular about mess." },
    ],
  },
  {
    key: "noisePreference", label: "Noise", icon: Volume1,
    options: [
      { value: "QUIET", label: "Quiet", icon: VolumeX, desc: "Prefers silence; uses headphones." },
      { value: "OKAY", label: "Some noise is fine", icon: Volume1, desc: "Comfortable with background noise." },
      { value: "NOISY", label: "Lively", icon: Volume2, desc: "Doesn’t mind a loud room." },
    ],
  },
  {
    key: "studyPreference", label: "Study style", icon: BookOpen,
    options: [
      { value: "ALONE", label: "Alone", icon: User, desc: "Needs focused quiet in the room." },
      { value: "GROUP", label: "In groups", icon: Users, desc: "Likes studying with others around." },
      { value: "FLEXIBLE", label: "Either", icon: Repeat, desc: "Comfortable either way." },
    ],
  },
  {
    key: "allergy", label: "Allergies", icon: ShieldAlert,
    options: [
      { value: "NONE", label: "None", desc: "No known allergies." },
      { value: "DIRT", label: "Dust", desc: "Sensitive to dust; needs a clean room." },
      { value: "PERFUME", label: "Fragrance", desc: "Sensitive to strong scents." },
      { value: "OTHERS", label: "Other", desc: "Has another allergy." },
    ],
  },
  {
    key: "roomTempPreference", label: "Room temperature", icon: Thermometer,
    options: [
      { value: "CHILLED", label: "Cold", desc: "Likes a cold room." },
      { value: "COOL", label: "Cool", desc: "Prefers it on the cooler side." },
      { value: "NORMAL", label: "Normal", desc: "Room temperature is fine." },
      { value: "FLEXIBLE", label: "Flexible", desc: "Adapts to any temperature." },
    ],
  },
  {
    key: "roomType", label: "Room size", icon: BedDouble,
    options: [
      { value: "TWO", label: "2 people", desc: "One roommate." },
      { value: "THREE", label: "3 people", desc: "Two roommates." },
      { value: "FOUR", label: "4 people", desc: "Three roommates." },
      { value: "FIVE", label: "5 people", desc: "A larger shared room." },
    ],
  },
];

const blank = () => Object.fromEntries(QUESTIONS.map((q) => [q.key, ""]));

function PreferenceForm({ initial, onSaved, onCancel }) {
  const toast = useToast();
  const [values, setValues] = useState(() => (initial ? Object.fromEntries(QUESTIONS.map((q) => [q.key, initial[q.key] || ""])) : blank()));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const answered = QUESTIONS.filter((q) => values[q.key]).length;

  const submit = async (e) => {
    e.preventDefault();
    const missing = QUESTIONS.filter((q) => !values[q.key]).map((q) => q.label.toLowerCase());
    if (missing.length) {
      setError(`Answer every question — still missing: ${missing.join(", ")}.`);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/api/preference", values);
      toast.success("Preferences saved");
      onSaved(data.preference);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your preferences"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card mx-auto max-w-3xl" noValidate>
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 className="section-title">Compatibility questions</h2>
          <p className="text-sm text-ink-3">There are no wrong answers — be honest.</p>
        </div>
        <span className="badge badge-neutral tabular-nums">
          {answered}/{QUESTIONS.length}
        </span>
      </div>

      <div className="space-y-6 px-5 py-5">
        {QUESTIONS.map((q) => (
          <fieldset key={q.key}>
            <legend className="mb-2.5 flex items-center gap-2 text-sm font-medium text-ink">
              <q.icon className="h-4 w-4 text-ink-3" aria-hidden /> {q.label}
            </legend>
            <div className={`grid gap-2 ${q.options.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1 sm:grid-cols-3"}`}>
              {q.options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className="choice justify-start sm:justify-center"
                  aria-pressed={values[q.key] === o.value}
                  onClick={() => setValues((v) => ({ ...v, [q.key]: o.value }))}
                >
                  {o.icon && <o.icon className="h-4 w-4" aria-hidden />}
                  {o.label}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <Spinner />} {saving ? "Saving…" : "Save preferences"}
        </button>
      </div>
    </form>
  );
}

export default function Preferences() {
  const { data: preference, loading, error, reload, setData } = useApi("/api/preference");
  const [editing, setEditing] = useState(false);

  if (loading) return <PageLoader />;

  const saved = (p) => {
    setData(p);
    setEditing(false);
  };

  return (
    <>
      <PageHeader
        title="Roommate preferences"
        description="Your answers decide who you’re matched with."
        actions={
          preference && !editing && (
            <button className="btn btn-secondary" onClick={() => setEditing(true)}>
              <Pencil className="h-4 w-4" /> Edit answers
            </button>
          )
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : editing ? (
        <PreferenceForm initial={preference} onSaved={saved} onCancel={() => setEditing(false)} />
      ) : !preference ? (
        <div className="card">
          <EmptyState
            icon={SlidersHorizontal}
            title="Tell us how you live"
            description="Answer seven quick questions so the matching engine can find compatible roommates for you."
            action={
              <button className="btn btn-primary" onClick={() => setEditing(true)}>
                Start — takes 1 minute
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="mb-5 flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden /> Preferences saved. You can change them any time before your room is assigned.
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {QUESTIONS.map((q) => {
              const opt = q.options.find((o) => o.value === preference[q.key]);
              return (
                <div key={q.key} className="card card-pad">
                  <IconTile icon={q.icon} tone="neutral" />
                  <p className="mt-3 text-xs text-ink-3">{q.label}</p>
                  <p className="font-medium text-ink">{opt?.label || "—"}</p>
                  {opt?.desc && <p className="mt-0.5 text-sm text-ink-3">{opt.desc}</p>}
                </div>
              );
            })}
            <div className="card card-pad border-brand-200 bg-brand-50 dark:border-brand-500/30 dark:bg-brand-500/10">
              <IconTile icon={Sparkles} tone="brand" />
              <p className="mt-3 text-xs text-ink-3">Next step</p>
              <p className="font-medium text-ink">Wait for matching</p>
              <p className="mt-0.5 text-sm text-ink-3">
                Your warden runs matching.{" "}
                <Link to="/student-dashboard/roommate" className="font-medium text-brand-700 hover:underline dark:text-brand-200">
                  Check your match
                </Link>
              </p>
            </div>
          </div>
        </>
      )}
    </>
  );
}
