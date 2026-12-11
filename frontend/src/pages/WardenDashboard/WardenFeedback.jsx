import { useMemo, useState } from "react";
import { MessageSquare, Star, Trophy, X } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { usePagination } from "../../hooks/usePagination";
import { Avatar, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, SkeletonRows, StatCard } from "../../components/ui";
import { StarDisplay } from "../../components/ui/Stars";
import { formatDate } from "../../utils/format";

/** Ratings 5→1 as horizontal bars on one baseline; each bar filters the list. */
function RatingDistribution({ counts, total, active, onSelect }) {
  return (
    <ul className="space-y-2.5" aria-label="Rating distribution">
      {[5, 4, 3, 2, 1].map((r) => {
        const n = counts[r] || 0;
        const pct = total ? Math.round((n / total) * 100) : 0;
        return (
          <li key={r}>
            <button
              onClick={() => onSelect(active === r ? 0 : r)}
              aria-pressed={active === r}
              title={`${r} star: ${n.toLocaleString()} (${pct}%)`}
              className={`grid w-full grid-cols-[3rem_1fr_4.5rem] items-center gap-3 rounded-md px-1 py-0.5 text-sm transition-colors hover:bg-surface-2 ${active && active !== r ? "opacity-50" : ""}`}
            >
              <span className="flex items-center gap-1 text-ink-2">
                {r} <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-viz-track">
                <span className="block h-full rounded-full bg-viz" style={{ width: `${pct}%` }} />
              </span>
              <span className="text-right tabular-nums text-ink">
                {n.toLocaleString()} <span className="text-ink-3">· {pct}%</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function WardenFeedback() {
  const { data, loading, error, reload } = useApi("/api/feedback", []);
  const [rating, setRating] = useState(0);
  const [q, setQ] = useState("");

  const list = useMemo(() => data || [], [data]);
  const counts = useMemo(() => list.reduce((c, f) => ({ ...c, [f.rating]: (c[f.rating] || 0) + 1 }), {}), [list]);
  const avg = list.length ? (list.reduce((s, f) => s + f.rating, 0) / list.length).toFixed(1) : "—";
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter((f) => (!rating || f.rating === rating) && (!s || `${f.comment} ${f.userId?.name || ""}`.toLowerCase().includes(s)));
  }, [list, rating, q]);
  const pager = usePagination(filtered, 15);

  return (
    <>
      <PageHeader title="Feedback" description="What students say about the mess and hostel." />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard icon={Star} tone="warning" label="Average rating" value={`${avg} / 5`} loading={loading} />
        <StatCard icon={MessageSquare} label="Responses" value={list.length.toLocaleString()} loading={loading} />
        <StatCard icon={Trophy} tone="success" label="5-star" value={(counts[5] || 0).toLocaleString()} loading={loading} />
      </div>

      {error ? (
        <div className="mt-6">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="card card-pad h-fit">
            <h2 className="section-title mb-1">Ratings</h2>
            <p className="mb-4 text-xs text-ink-3">Select a row to filter the comments.</p>
            {loading ? <SkeletonRows rows={3} /> : <RatingDistribution counts={counts} total={list.length} active={rating} onSelect={setRating} />}
          </section>

          <section className="card overflow-hidden lg:col-span-2">
            <div className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center">
              <SearchInput value={q} onChange={setQ} placeholder="Search comments or students" className="sm:flex-1" />
              {rating > 0 && (
                <button className="btn btn-secondary btn-sm" onClick={() => setRating(0)}>
                  {rating}-star only <X className="h-3.5 w-3.5" aria-label="Clear rating filter" />
                </button>
              )}
            </div>
            {loading ? (
              <div className="p-5">
                <SkeletonRows rows={6} />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState icon={MessageSquare} title={list.length ? "No feedback matches" : "No feedback yet"} />
            ) : (
              <>
                <ul className="divide-y divide-line">
                  {pager.pageItems.map((f) => (
                    <li key={f._id} className="flex gap-3 px-5 py-4">
                      <Avatar name={f.userId?.name || "?"} size="h-8 w-8 text-xs" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                          <p className="text-sm font-medium text-ink">{f.userId?.name || "Deleted student"}</p>
                          <time className="text-xs text-ink-3" dateTime={f.createdAt}>
                            {formatDate(f.createdAt)}
                          </time>
                        </div>
                        <StarDisplay rating={f.rating} />
                        <p className="mt-1 text-sm break-words text-ink-2">{f.comment}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <Pagination {...pager} onPage={pager.setPage} noun="responses" />
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
