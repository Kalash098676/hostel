import { useMemo, useState } from "react";
import { AlertTriangle, Bell, CheckCheck, Megaphone, Send, Siren, UserPlus, Users, Wrench } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { usePagination } from "../../hooks/usePagination";
import { useToast } from "../../hooks/useToast";
import { EmptyState, ErrorState, Field, IconTile, PageHeader, Pagination, SkeletonRows, Spinner } from "../../components/ui";
import { formatDateTime, timeAgo } from "../../utils/format";

const ANNOUNCE = [
  { value: "GENERAL", label: "General", icon: Megaphone, tone: "brand" },
  { value: "MAINTENANCE", label: "Maintenance", icon: Wrench, tone: "warning" },
  { value: "ROOMMATE", label: "Roommates", icon: Users, tone: "info" },
  { value: "ALERT", label: "Alert", icon: AlertTriangle, tone: "danger" },
];
const META = {
  ...Object.fromEntries(ANNOUNCE.map((a) => [a.value, a])),
  SOS: { label: "SOS", icon: Siren, tone: "danger" },
  NEW_STUDENT: { label: "New student", icon: UserPlus, tone: "success" },
  NEW_COMPLAINT: { label: "Complaint", icon: Wrench, tone: "warning" },
  NEW_FEEDBACK: { label: "Feedback", icon: Bell, tone: "neutral" },
};
const FILTERS = [
  { id: "", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "announce", label: "Announcements" },
  { id: "alerts", label: "Alerts" },
];
const isAnnouncement = (n) => ANNOUNCE.some((a) => a.value === n.type);

export default function WardenNotifications() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi("/api/notification/all?limit=300", []);
  const [message, setMessage] = useState("");
  const [type, setType] = useState("GENERAL");
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState("");

  const list = useMemo(() => data || [], [data]);
  const filtered = useMemo(
    () =>
      list.filter((n) =>
        filter === "unread" ? n.unread : filter === "announce" ? isAnnouncement(n) : filter === "alerts" ? !isAnnouncement(n) : true
      ),
    [list, filter]
  );
  const pager = usePagination(filtered, 15);
  const unread = list.filter((n) => n.unread).length;

  const send = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      const { data: created } = await api.post("/api/notification", { message: message.trim(), type });
      setData((l) => [created, ...(l || [])]);
      setMessage("");
      toast.success("Announcement sent to all students");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not send the announcement"));
    } finally {
      setSending(false);
    }
  };

  const markRead = async (n) => {
    try {
      await api.put(`/api/notification/${n._id}`);
      setData((l) => l.map((x) => (x._id === n._id ? { ...x, unread: false } : x)));
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the notification"));
    }
  };

  return (
    <>
      <PageHeader title="Notifications" description="Broadcast announcements and review alerts from students." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <form onSubmit={send} className="card card-pad h-fit space-y-4">
          <h2 className="section-title">New announcement</h2>
          <Field label="Category">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Category">
              {ANNOUNCE.map(({ value, label, icon: Icon }) => (
                <button key={value} type="button" className="choice justify-start gap-2 px-3 py-2 text-sm" aria-pressed={type === value} onClick={() => setType(value)}>
                  <Icon className="h-4 w-4" aria-hidden /> {label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Message" htmlFor="announce-msg" hint={`${message.length}/1000`}>
            <textarea id="announce-msg" className="input min-h-28" maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="e.g. Water supply will be off in Block A from 2–4 PM today." />
          </Field>
          <button type="submit" className="btn btn-primary w-full" disabled={sending || !message.trim()}>
            {sending ? <Spinner /> : <Send className="h-4 w-4" />} Send to all students
          </button>
        </form>

        <section className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="section-title">
              Activity {unread > 0 && <span className="badge badge-brand ml-1">{unread} unread</span>}
            </h2>
            <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
              {FILTERS.map((f) => (
                <button key={f.id} className="choice shrink-0 px-3 py-1.5 text-xs" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          {loading ? (
            <div className="p-5">
              <SkeletonRows rows={6} />
            </div>
          ) : error ? (
            <div className="p-5">
              <ErrorState message={error} onRetry={reload} />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={Bell} title="Nothing here" description={filter ? "No notifications in this view." : "Announcements and alerts will appear here."} />
          ) : (
            <>
              <ul className="divide-y divide-line">
                {pager.pageItems.map((n) => {
                  const m = META[n.type] || META.GENERAL;
                  return (
                    <li key={n._id} className={`flex gap-3 px-5 py-4 ${n.unread ? "bg-brand-50/40 dark:bg-brand-500/5" : ""}`}>
                      <IconTile icon={m.icon} tone={m.tone} className="h-9 w-9" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-ink-2">{m.label}</span>
                          <time className="text-xs text-ink-3" dateTime={n.createdAt} title={formatDateTime(n.createdAt)}>
                            {timeAgo(n.createdAt)}
                          </time>
                        </div>
                        <p className="mt-0.5 text-sm break-words text-ink">{n.message}</p>
                      </div>
                      {n.unread && (
                        <button className="icon-btn h-8 w-8 shrink-0" onClick={() => markRead(n)} aria-label="Mark as read" title="Mark as read">
                          <CheckCheck className="h-4 w-4" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
              <Pagination {...pager} onPage={pager.setPage} noun="notifications" />
            </>
          )}
        </section>
      </div>
    </>
  );
}
