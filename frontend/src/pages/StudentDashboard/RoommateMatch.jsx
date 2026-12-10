import { Link } from "react-router-dom";
import { BedDouble, Check, CheckCircle2, Circle, Clock, Mail, Users } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { Avatar, ErrorState, Meter, PageHeader, PageLoader, StatusBadge } from "../../components/ui";
import { humanize } from "../../utils/format";

const SIZE = { TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

function NotMatched() {
  const profile = useApi("/api/student/profile");
  const pref = useApi("/api/preference");
  const steps = [
    { done: Boolean(profile.data?.profileComplete), label: "Complete your profile", hint: "Branch, year, gender and hostel.", to: "/student-dashboard/profile" },
    { done: Boolean(pref.data), label: "Answer the preference questions", hint: "Seven questions about how you live.", to: "/student-dashboard/preferences" },
    { done: false, label: "Wait for your warden to run matching", hint: "Your group will appear here." },
  ];
  const loading = profile.loading || pref.loading;

  return (
    <div className="card mx-auto max-w-xl p-6 sm:p-8">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-50 text-accent-700 dark:bg-accent-500/10 dark:text-accent-500">
        <Users className="h-6 w-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-ink">You haven’t been matched yet</h2>
      <p className="mt-1 text-sm text-ink-3">Finish these steps so you’re included the next time matching runs.</p>
      <ol className="mt-6 space-y-3">
        {steps.map((s, i) => {
          const Icon = s.done ? CheckCircle2 : i === 2 ? Clock : Circle;
          return (
            <li key={s.label} className="flex items-start gap-3 rounded-xl border border-line p-3.5">
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${s.done ? "text-emerald-600 dark:text-emerald-400" : "text-ink-3"}`} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium ${s.done ? "text-ink-3 line-through" : "text-ink"}`}>{s.label}</p>
                <p className="text-xs text-ink-3">{s.hint}</p>
              </div>
              {s.to && !s.done && !loading && (
                <Link to={s.to} className="btn btn-secondary btn-sm">
                  Go
                </Link>
              )}
              {s.done && <span className="sr-only">Done</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function RoommateMatch() {
  const { user } = useAuth();
  const { data: match, loading, error, reload } = useApi("/api/matching/my");

  if (loading) return <PageLoader />;

  if (error)
    return (
      <>
        <PageHeader title="Roommate match" />
        <ErrorState message={error} onRetry={reload} />
      </>
    );

  if (!match)
    return (
      <>
        <PageHeader title="Roommate match" description="See who you’ll be living with." />
        <NotMatched />
      </>
    );

  const roommates = match.students.filter((s) => String(s._id) !== String(user?.id) && s.email !== user?.email);
  const confirmed = match.status === "CONFIRMED" && match.roomId;
  const size = SIZE[match.roomType] || match.students.length;

  return (
    <>
      <PageHeader title="Roommate match" description="See who you’ll be living with." />

      <div
        className={`mb-6 flex items-start gap-3 rounded-xl border p-4 ${
          confirmed
            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-500/25 dark:bg-emerald-500/10"
            : "border-amber-200 bg-amber-50 dark:border-amber-500/25 dark:bg-amber-500/10"
        }`}
        role="status"
      >
        {confirmed ? (
          <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
        ) : (
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
        )}
        <div>
          <p className={`text-sm font-medium ${confirmed ? "text-emerald-900 dark:text-emerald-200" : "text-amber-900 dark:text-amber-200"}`}>
            {confirmed ? `You’re in room ${match.roomId}` : "Matched — waiting for a room"}
          </p>
          <p className={`text-sm ${confirmed ? "text-emerald-800 dark:text-emerald-300" : "text-amber-800 dark:text-amber-300"}`}>
            {confirmed ? "Your warden has assigned your group a room." : "Your warden will assign your group a room soon."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="card card-pad lg:col-span-2">
          <h2 className="section-title mb-4">
            Your roommate{roommates.length === 1 ? "" : "s"} <span className="font-normal text-ink-3">({roommates.length})</span>
          </h2>
          {roommates.length === 0 ? (
            <p className="text-sm text-ink-3">You’re the first in this group. More students will be added by your warden.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {roommates.map((r) => (
                <li key={r._id} className="flex items-center gap-3 rounded-xl border border-line p-3.5">
                  <Avatar name={r.name} size="h-10 w-10 text-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{r.name}</p>
                    <p className="truncate text-xs text-ink-3">{r.email}</p>
                  </div>
                  <a href={`mailto:${r.email}`} className="icon-btn h-8 w-8" aria-label={`Email ${r.name}`}>
                    <Mail className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card card-pad">
          <h2 className="section-title mb-4">Match details</h2>
          <Meter label="Compatibility" value={match.compatibilityScore} max={100} suffix="%" />
          <dl className="mt-5 divide-y divide-line text-sm">
            {[
              ["Status", <StatusBadge key="s" status={match.status} />],
              ["Hostel", humanize(match.hostelType)],
              ["Room size", `${size} people`],
              ["Group", `${match.students.length} of ${size} filled`],
              [
                "Room",
                confirmed ? (
                  <span key="r" className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <BedDouble className="h-4 w-4 text-ink-3" aria-hidden /> {match.roomId}
                  </span>
                ) : (
                  "Not assigned yet"
                ),
              ],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-ink-3">{k}</dt>
                <dd className="text-right text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
