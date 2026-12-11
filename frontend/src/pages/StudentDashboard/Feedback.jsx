import { MessageSquareText, Star, TrendingUp } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { EmptyState, ErrorState, PageHeader, SkeletonRows, StatCard } from "../../components/ui";
import { StarDisplay } from "../../components/ui/Stars";
import MealRating from "./MealRating";
import { formatDate } from "../../utils/format";

export default function Feedback() {
  const { data, loading, error, reload, setData } = useApi("/api/feedback/my", []);
  const list = data || [];
  const avg = list.length ? (list.reduce((s, f) => s + f.rating, 0) / list.length).toFixed(1) : "—";

  return (
    <>
      <PageHeader title="Feedback" description="Tell the mess and hostel office how things are going." />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard icon={MessageSquareText} label="Submitted" value={list.length} loading={loading} />
        <StatCard icon={TrendingUp} tone="warning" label="Your average" value={avg} loading={loading} />
        <StatCard icon={Star} tone="accent" label="Latest rating" value={list[0]?.rating ?? "—"} loading={loading} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <MealRating title="Share feedback" description="Your rating goes to the warden and mess staff." rows={4} onSubmitted={(f) => setData((prev) => [f, ...(prev || [])])} />
        </div>

        <section className="card lg:col-span-2">
          <h2 className="section-title border-b border-line px-5 py-4">Your history</h2>
          {loading ? (
            <div className="p-5">
              <SkeletonRows />
            </div>
          ) : error ? (
            <div className="p-5">
              <ErrorState message={error} onRetry={reload} />
            </div>
          ) : list.length === 0 ? (
            <EmptyState icon={Star} title="No feedback yet" description="Your submitted ratings will appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {list.map((f) => (
                <li key={f._id} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <StarDisplay rating={f.rating} />
                    <time className="text-xs text-ink-3" dateTime={f.createdAt}>
                      {formatDate(f.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1.5 text-sm break-words text-ink-2">{f.comment}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
