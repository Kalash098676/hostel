import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle, ArrowRight, BadgeCheck, Bell, BedDouble, CheckCircle2, ClipboardList, Clock, Plus,
  ScrollText, Siren, Users,
} from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { EmptyState, IconTile, PageHeader, SkeletonRows, StatCard } from "../../components/ui";
import VisitorPassModal from "../../components/Resources/VisitorPassModal";
import HostelRulesModal from "../../components/Resources/HostelRulesModal";
import EmergencyModal from "../../components/Resources/EmergencyModal";
import MealRating from "./MealRating";
import { greeting, humanize, timeAgo } from "../../utils/format";

const MEALS = [
  { key: "BREAKFAST", label: "Breakfast", time: "7:30 – 9:30 AM" },
  { key: "LUNCH", label: "Lunch", time: "12:30 – 2:30 PM" },
  { key: "SNACKS", label: "Snacks", time: "4:30 – 5:30 PM" },
  { key: "DINNER", label: "Dinner", time: "7:30 – 9:30 PM" },
];

const ANNOUNCEMENT_TONE = { ALERT: "danger", MAINTENANCE: "warning", ROOMMATE: "accent", GENERAL: "brand" };

function TodayMenu() {
  const { data, loading, error } = useApi("/api/menu", []);
  const day = new Date().toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
  const meals = data?.[0]?.meals?.[day];

  return (
    <section className="card card-pad">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="section-title">Today’s menu</h2>
        <span className="badge badge-neutral">{humanize(day)}</span>
      </div>
      {loading ? (
        <SkeletonRows rows={2} />
      ) : error ? (
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
      ) : !meals ? (
        <EmptyState compact title="No menu for today" description="The mess hasn’t published today’s menu yet." />
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {MEALS.map(({ key, label, time }) => (
            <li key={key} className="rounded-xl bg-surface-2 p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-ink">{label}</p>
                <p className="text-xs text-ink-3">{time}</p>
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-ink-2">{meals[key]?.length ? meals[key].join(", ") : "Not announced"}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Announcements() {
  const { data, loading, error } = useApi("/api/notification", []);
  const items = (data || []).slice(0, 5);
  return (
    <section className="card card-pad">
      <h2 className="section-title mb-4">Announcements</h2>
      {loading ? (
        <SkeletonRows rows={3} />
      ) : error ? (
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
      ) : items.length === 0 ? (
        <EmptyState compact icon={Bell} title="No announcements" description="Updates from your warden will show up here." />
      ) : (
        <ul className="space-y-4">
          {items.map((n) => (
            <li key={n._id} className="flex gap-3">
              <IconTile icon={n.type === "ALERT" ? AlertCircle : Bell} tone={ANNOUNCEMENT_TONE[n.type] || "brand"} className="h-8 w-8" />
              <div className="min-w-0">
                <p className="text-sm text-ink">{n.message}</p>
                <p className="mt-0.5 text-xs text-ink-3">
                  {humanize(n.type)} · {timeAgo(n.createdAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Overview() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const profile = useApi("/api/student/profile");
  const complaints = useApi("/api/complaint/my", []);
  const match = useApi("/api/matching/my");
  const [modal, setModal] = useState(null);

  const list = complaints.data || [];
  const open = list.filter((c) => c.status !== "RESOLVED").length;
  const resolved = list.length - open;
  const p = profile.data;

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`${greeting()}, ${(p?.name || user?.name || "there").split(" ")[0]}`}
        description="Here’s what’s happening in your hostel."
        actions={
          <button className="btn btn-primary" onClick={() => navigate("/student-dashboard/complaints", { state: { compose: true } })}>
            <Plus className="h-4 w-4" /> New complaint
          </button>
        }
      />

      {p && !p.profileComplete && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/25 dark:bg-amber-500/10">
          <div className="flex gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
            <div>
              <p className="text-sm font-medium text-amber-900 dark:text-amber-200">Finish setting up your profile</p>
              <p className="text-sm text-amber-800 dark:text-amber-300">Your branch, year, gender and hostel are needed for room allocation and roommate matching.</p>
            </div>
          </div>
          <Link to="/student-dashboard/profile" className="btn btn-secondary shrink-0">
            Complete profile <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={BedDouble} label="Your room" value={p?.roomId || "Not assigned"} loading={profile.loading} hint={p?.hostelType ? humanize(p.hostelType) : undefined} />
        <StatCard icon={ClipboardList} tone="warning" label="Open complaints" value={open} loading={complaints.loading} />
        <StatCard icon={CheckCircle2} tone="success" label="Resolved" value={resolved} loading={complaints.loading} />
        <StatCard
          icon={Users}
          tone="accent"
          label="Roommate match"
          value={match.data ? `${match.data.students.length} people` : "Not yet"}
          loading={match.loading}
          hint={match.data ? humanize(match.data.status) : "Set your preferences"}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <TodayMenu />
          <section className="card card-pad">
            <h2 className="section-title mb-4">Quick actions</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { id: "visitor", label: "Visitor pass", icon: BadgeCheck, tone: "brand" },
                { id: "rules", label: "Hostel rules", icon: ScrollText, tone: "neutral" },
                { id: "emergency", label: "Emergency", icon: Siren, tone: "danger" },
                { id: "roommate", label: "My roommates", icon: Users, tone: "accent" },
              ].map(({ id, label, icon, tone }) => (
                <button
                  key={id}
                  onClick={() => (id === "roommate" ? navigate("/student-dashboard/roommate") : setModal(id))}
                  className="flex flex-col items-center gap-2.5 rounded-xl border border-line p-4 text-sm font-medium text-ink-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-ink"
                >
                  <IconTile icon={icon} tone={tone} className="h-10 w-10" />
                  {label}
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <MealRating />
          <Announcements />
          {complaints.data?.length > 0 && (
            <section className="card card-pad">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="section-title">Latest complaint</h2>
                <Link to="/student-dashboard/complaints" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-300">
                  View all
                </Link>
              </div>
              <p className="text-sm font-medium text-ink">{list[0].title}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-3">
                <Clock className="h-3.5 w-3.5" aria-hidden /> {timeAgo(list[0].createdAt)} · {humanize(list[0].status)}
              </p>
            </section>
          )}
        </div>
      </div>

      <VisitorPassModal isOpen={modal === "visitor"} onClose={() => setModal(null)} />
      <HostelRulesModal isOpen={modal === "rules"} onClose={() => setModal(null)} />
      <EmergencyModal isOpen={modal === "emergency"} onClose={() => setModal(null)} />
    </>
  );
}
