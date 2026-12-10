import { Link } from "react-router-dom";
import {
  Activity, AlertCircle, ArrowRight, BarChart3, BedDouble, Bell, ShieldCheck, Star, UserCheck, UserPlus, Users,
} from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { EmptyState, ErrorState, IconTile, Meter, PageHeader, SkeletonRows, StatCard, StatusBadge } from "../../components/ui";
import { greeting, timeAgo } from "../../utils/format";

const ACTIVITY = {
  STUDENT_REGISTRATION: { icon: UserPlus, tone: "brand", label: "New student" },
  COMPLAINT: { icon: AlertCircle, tone: "warning", label: "Complaint" },
  VISITOR_PASS: { icon: ShieldCheck, tone: "accent", label: "Visitor pass" },
};

const SHORTCUTS = [
  { to: "/warden-dashboard/students", icon: Users, label: "Students", hint: "Add, verify and edit residents" },
  { to: "/warden-dashboard/rooms", icon: BedDouble, label: "Rooms", hint: "Occupancy and allocation" },
  { to: "/warden-dashboard/matches", icon: UserCheck, label: "Roommate matching", hint: "Run matching, assign rooms" },
  { to: "/warden-dashboard/notifications", icon: Bell, label: "Announcements", hint: "Message every resident" },
  { to: "/warden-dashboard/reports", icon: BarChart3, label: "Reports", hint: "Metrics and CSV exports" },
];

export default function WardenOverview() {
  const { user } = useAuth();
  const { data: d, loading, error, reload } = useApi("/api/warden/dashboard");

  return (
    <>
      <PageHeader
        eyebrow={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        title={`${greeting()}, ${(user?.name || "Warden").split(" ")[0]}`}
        description="Here’s the state of the hostel right now."
        actions={
          <>
            <Link to="/warden-dashboard/notifications" className="btn btn-secondary">
              <Bell className="h-4 w-4" /> Announce
            </Link>
            <Link to="/warden-dashboard/students" state={{ create: true }} className="btn btn-primary">
              <UserPlus className="h-4 w-4" /> Add student
            </Link>
          </>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard icon={Users} label="Students" value={d?.totalStudents?.toLocaleString()} hint={d && `${d.pendingVerification.toLocaleString()} awaiting verification`} loading={loading} />
            <StatCard icon={BedDouble} tone="success" label="Occupancy" value={d && `${d.occupancyPercentage}%`} hint={d && `${d.availableBeds.toLocaleString()} beds free`} loading={loading} />
            <StatCard icon={AlertCircle} tone="warning" label="Open complaints" value={d && (d.pendingComplaints + d.inProgressComplaints).toLocaleString()} hint={d && `${d.urgentComplaints} high priority`} loading={loading} />
            <StatCard icon={ShieldCheck} tone="accent" label="Passes to review" value={d?.pendingPasses?.toLocaleString()} hint={d && `Feedback avg ${d.averageRating} / 5`} loading={loading} />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="card lg:col-span-2">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="section-title flex items-center gap-2">
                  <Activity className="h-4 w-4 text-ink-3" aria-hidden /> Recent activity
                </h2>
              </div>
              {loading ? (
                <div className="p-5">
                  <SkeletonRows rows={6} />
                </div>
              ) : !d.activityFeed?.length ? (
                <EmptyState icon={Activity} title="No recent activity" />
              ) : (
                <ul className="divide-y divide-line">
                  {d.activityFeed.map((a) => {
                    const meta = ACTIVITY[a.type] || ACTIVITY.COMPLAINT;
                    return (
                      <li key={`${a.type}-${a.id}`} className="flex items-center gap-3 px-5 py-3.5">
                        <IconTile icon={meta.icon} tone={meta.tone} className="h-8 w-8" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-ink">{a.title}</p>
                          <p className="text-xs text-ink-3">
                            {meta.label} · {timeAgo(a.time)}
                          </p>
                        </div>
                        {a.type === "STUDENT_REGISTRATION" ? <span className="badge badge-brand">New</span> : <StatusBadge status={a.badge} />}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <div className="space-y-6">
              <section className="card card-pad">
                <h2 className="section-title mb-4">At a glance</h2>
                {loading ? (
                  <SkeletonRows rows={3} />
                ) : (
                  <div className="space-y-4">
                    <Meter label="Beds occupied" value={d.occupiedBeds} max={d.totalCapacity} />
                    <Meter label="Students verified" value={d.verifiedStudents} max={d.totalStudents} />
                    <Meter label="Complaints resolved" value={d.resolvedComplaints} max={d.totalComplaints} />
                  </div>
                )}
                {!loading && (
                  <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-3">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden /> Average feedback {d.averageRating} / 5 · {d.totalStaff} staff · {d.totalRooms.toLocaleString()} rooms
                  </p>
                )}
              </section>

              <section className="card">
                <h2 className="section-title border-b border-line px-5 py-4">Shortcuts</h2>
                <ul className="divide-y divide-line">
                  {SHORTCUTS.map(({ to, icon, label, hint }) => (
                    <li key={to}>
                      <Link to={to} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/60">
                        <IconTile icon={icon} tone="neutral" className="h-8 w-8" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-ink">{label}</span>
                          <span className="block truncate text-xs text-ink-3">{hint}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </>
      )}
    </>
  );
}
