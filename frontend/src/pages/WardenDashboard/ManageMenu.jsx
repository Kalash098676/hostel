import { useState } from "react";
import { Save, UtensilsCrossed } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { ErrorState, Field, PageHeader, PageLoader, Spinner } from "../../components/ui";
import { humanize } from "../../utils/format";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const MEALS = [
  { key: "BREAKFAST", time: "7:30 – 9:30 AM" },
  { key: "LUNCH", time: "12:30 – 2:30 PM" },
  { key: "SNACKS", time: "4:30 – 5:30 PM" },
  { key: "DINNER", time: "7:30 – 9:30 PM" },
];
const todayKey = () => new Date().toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();

/** Editor for one day; remounted (via key) whenever the day or saved menu changes. */
function DayEditor({ day, menu, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState(() => Object.fromEntries(MEALS.map(({ key }) => [key, (menu?.meals?.[day]?.[key] || []).join(", ")])));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const dayMeals = Object.fromEntries(MEALS.map(({ key }) => [key, values[key].split(",").map((s) => s.trim()).filter(Boolean)]));
    try {
      const meals = { ...(menu?.meals || {}), [day]: dayMeals };
      const { data } = menu?._id ? await api.put(`/api/menu/${menu._id}`, { meals }) : await api.post("/api/menu", { meals });
      toast.success(`${humanize(day)} menu saved`);
      onSaved(data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save the menu"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="card">
      <div className="flex items-center gap-2 border-b border-line px-5 py-4">
        <UtensilsCrossed className="h-4 w-4 text-ink-3" aria-hidden />
        <h2 className="section-title">{humanize(day)}</h2>
        {day === todayKey() && <span className="badge badge-brand">Today</span>}
      </div>
      <div className="space-y-4 p-5">
        {MEALS.map(({ key, time }) => (
          <Field key={key} label={`${humanize(key)} · ${time}`} htmlFor={`meal-${key}`} hint="Separate items with commas.">
            <input id={`meal-${key}`} className="input" value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} placeholder="e.g. Dal, Rice, Roti, Salad" />
          </Field>
        ))}
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="flex justify-end border-t border-line px-5 py-4">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? <Spinner /> : <Save className="h-4 w-4" />} Save {humanize(day).toLowerCase()}
        </button>
      </div>
    </form>
  );
}

export default function ManageMenu() {
  const { user } = useAuth();
  const { data, loading, error, reload, setData } = useApi("/api/menu", []);
  const [day, setDay] = useState(todayKey);
  const menu = data?.[0] || null;

  if (loading) return <PageLoader />;

  return (
    <>
      <PageHeader title="Mess menu" description="The weekly menu every student sees on their dashboard." />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div>
            <div className="-mx-1 mb-4 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Day">
              {DAYS.map((d) => (
                <button key={d} role="tab" aria-selected={day === d} aria-pressed={day === d} className="choice shrink-0 px-3 py-1.5 text-xs" onClick={() => setDay(d)}>
                  {humanize(d).slice(0, 3)}
                </button>
              ))}
            </div>
            <DayEditor key={`${day}-${menu?.updatedAt || ""}`} day={day} menu={menu} onSaved={(m) => setData([m])} />
          </div>

          <section className="card overflow-hidden">
            <h2 className="section-title border-b border-line px-5 py-4">This week</h2>
            <div className="relative overflow-x-auto">
              <table className="table min-w-[560px]">
                <thead>
                  <tr>
                    <th>Day</th>
                    {MEALS.map(({ key }) => (
                      <th key={key}>{humanize(key)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((d) => (
                    <tr key={d} className={`cursor-pointer ${d === day ? "bg-brand-50/60 dark:bg-brand-500/10" : ""}`} onClick={() => setDay(d)}>
                      <td className="font-medium whitespace-nowrap text-ink">{humanize(d).slice(0, 3)}</td>
                      {MEALS.map(({ key }) => (
                        <td key={key} className="max-w-[10rem] text-xs">
                          <span className="line-clamp-2">{menu?.meals?.[d]?.[key]?.join(", ") || <span className="text-ink-3">—</span>}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {user?.role === "ROLE_STAFF" && <p className="border-t border-line px-5 py-3 text-xs text-ink-3">Mess staff can update the menu too.</p>}
          </section>
        </div>
      )}
    </>
  );
}
