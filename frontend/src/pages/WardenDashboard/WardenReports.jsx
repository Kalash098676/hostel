import { useState } from "react";
import { BedDouble, ClipboardList, Download, RefreshCw, ShieldCheck, Star, Users } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import { ErrorState, IconTile, Meter, PageHeader, PageLoader, Spinner } from "../../components/ui";
import { downloadCsv, formatDate, formatDateTime } from "../../utils/format";

const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

function ReportCard({ icon, tone, title, value, rows, children }) {
  return (
    <section className="card card-pad">
      <div className="flex items-center gap-3">
        <IconTile icon={icon} tone={tone} />
        <div>
          <h2 className="text-sm text-ink-3">{title}</h2>
          <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">{value}</p>
        </div>
      </div>
      {rows && (
        <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between py-2">
              <dt className="text-ink-2">{k}</dt>
              <dd className="font-medium text-ink tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}

export default function WardenReports() {
  const toast = useToast();
  const { data: r, loading, error, reload } = useApi("/api/warden/reports", null);
  const [exporting, setExporting] = useState("");

  const exportData = async (kind) => {
    setExporting(kind);
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      if (kind === "students") {
        const { data } = await api.get("/api/warden/all-students");
        downloadCsv(`students-${stamp}.csv`, [
          ["Name", "Email", "Phone", "Branch", "Year", "Gender", "Hostel", "Room", "Status", "Registered"],
          ...data.map((s) => [s.name, s.email, s.contactNo, s.branch, s.year, s.gender, s.hostelType, s.room, s.status, formatDate(s.registrationDate)]),
        ]);
      } else if (kind === "rooms") {
        const { data } = await api.get("/api/warden/rooms");
        downloadCsv(`rooms-${stamp}.csv`, [
          ["Room", "Block", "Floor", "Hostel", "Capacity", "Occupied", "Status", "Occupants"],
          ...data.map((x) => [x.roomNumber, x.block, x.floor, x.hostelType, x.capacity, x.occupiedBeds, x.status, x.occupants.map((o) => o.name).join("; ")]),
        ]);
      } else {
        const m = r;
        downloadCsv(`summary-${stamp}.csv`, [
          ["Metric", "Value"],
          ["Generated", formatDateTime(m.timestamp)],
          ["Students", m.studentMetrics.total],
          ["Profiles complete", m.studentMetrics.verified],
          ["Profiles pending", m.studentMetrics.pending],
          ["Rooms", m.roomMetrics.totalRooms],
          ["Beds", m.roomMetrics.totalCapacity],
          ["Beds occupied", m.roomMetrics.occupiedBeds],
          ["Complaints", m.complaintMetrics.total],
          ["Complaints pending", m.complaintMetrics.pending],
          ["Complaints in progress", m.complaintMetrics.inProgress],
          ["Complaints resolved", m.complaintMetrics.resolved],
          ["Visitor passes", m.visitorPassMetrics.total],
          ["Passes approved", m.visitorPassMetrics.approved],
          ["Passes pending", m.visitorPassMetrics.pending],
          ["Passes rejected", m.visitorPassMetrics.rejected],
          ["Feedback responses", m.feedbackMetrics.total],
          ["Average rating", m.feedbackMetrics.average],
        ]);
      }
      toast.success("Export downloaded");
    } catch (err) {
      toast.error(getErrorMessage(err, "Export failed"));
    } finally {
      setExporting("");
    }
  };

  if (loading) return <PageLoader />;

  const exportBtn = (kind, label) => (
    <button key={kind} className="btn btn-secondary" onClick={() => exportData(kind)} disabled={!!exporting || !r}>
      {exporting === kind ? <Spinner /> : <Download className="h-4 w-4" />} {label}
    </button>
  );

  return (
    <>
      <PageHeader
        title="Reports"
        description={r ? `Live figures from the database · generated ${formatDateTime(r.timestamp)}` : "Live figures from the database."}
        actions={
          <button className="btn btn-ghost" onClick={reload}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        }
      />

      {error || !r ? (
        <ErrorState message={error || "No report data"} onRetry={reload} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ReportCard icon={Users} tone="brand" title="Students" value={r.studentMetrics.total.toLocaleString()} rows={[["Profile complete", r.studentMetrics.verified.toLocaleString()], ["Profile pending", r.studentMetrics.pending.toLocaleString()]]} />
            <ReportCard icon={BedDouble} tone="success" title="Rooms" value={r.roomMetrics.totalRooms.toLocaleString()}>
              <div className="mt-4 border-t border-line pt-4">
                <Meter label="Beds occupied" value={r.roomMetrics.occupiedBeds} max={r.roomMetrics.totalCapacity} />
              </div>
            </ReportCard>
            <ReportCard
              icon={ClipboardList}
              tone="warning"
              title="Complaints"
              value={r.complaintMetrics.total.toLocaleString()}
              rows={[
                ["Pending", r.complaintMetrics.pending.toLocaleString()],
                ["In progress", r.complaintMetrics.inProgress.toLocaleString()],
                ["Resolved", `${r.complaintMetrics.resolved.toLocaleString()} (${pct(r.complaintMetrics.resolved, r.complaintMetrics.total)}%)`],
              ]}
            />
            <ReportCard
              icon={ShieldCheck}
              tone="info"
              title="Visitor passes"
              value={r.visitorPassMetrics.total.toLocaleString()}
              rows={[
                ["Approved", r.visitorPassMetrics.approved.toLocaleString()],
                ["Pending", r.visitorPassMetrics.pending.toLocaleString()],
                ["Rejected", r.visitorPassMetrics.rejected.toLocaleString()],
              ]}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="card card-pad">
              <div className="mb-4 flex items-center gap-3">
                <IconTile icon={Star} tone="warning" />
                <div>
                  <h2 className="section-title">Feedback ratings</h2>
                  <p className="text-sm text-ink-3">
                    {r.feedbackMetrics.total.toLocaleString()} responses · average {r.feedbackMetrics.average || "—"} / 5
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                {[5, 4, 3, 2, 1].map((s) => (
                  <Meter key={s} label={`${s} star`} value={r.feedbackMetrics.distribution[s] || 0} max={r.feedbackMetrics.total} />
                ))}
              </div>
            </section>

            <section className="card card-pad">
              <h2 className="section-title">Export data</h2>
              <p className="mt-1 mb-4 text-sm text-ink-3">CSV files open in Excel, Numbers or Google Sheets.</p>
              <div className="flex flex-wrap gap-2">
                {exportBtn("summary", "Summary")}
                {exportBtn("students", "All students")}
                {exportBtn("rooms", "Rooms & occupants")}
              </div>
            </section>
          </div>
        </>
      )}
    </>
  );
}
