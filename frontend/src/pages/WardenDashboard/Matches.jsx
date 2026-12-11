import { useMemo, useState } from "react";
import { BedDouble, CheckCircle2, Clock, Percent, Play, Plus, Users } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { usePagination } from "../../hooks/usePagination";
import { useToast } from "../../hooks/useToast";
import Modal from "../../components/ui/Modal";
import StudentPicker from "../../components/ui/StudentPicker";
import { Avatar, EmptyState, ErrorState, Field, PageHeader, Pagination, SearchInput, SkeletonRows, Spinner, StatCard, StatusBadge } from "../../components/ui";
import { HOSTELS, humanize } from "../../utils/format";

const SIZE = { TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
const MATCH_LABEL = { INCOMPLETE: "Needs members", COMPLETE: "Awaiting room", CONFIRMED: "Room assigned" };

function AssignRoom({ match, onClose, onSaved }) {
  const toast = useToast();
  const rooms = useApi("/api/warden/rooms", []);
  const [roomId, setRoomId] = useState(match.roomId || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fits = useMemo(
    () =>
      (rooms.data || []).filter(
        (r) => r.hostelType === match.hostelType && r.status !== "MAINTENANCE" && r.capacity - r.occupiedBeds >= match.students.length
      ),
    [rooms.data, match]
  );

  const submit = async (e) => {
    e.preventDefault();
    if (!roomId.trim()) return setError("Enter a room number.");
    setSaving(true);
    setError("");
    try {
      await api.put(`/api/matching/${match._id}/assign-room`, { roomId: roomId.trim() });
      toast.success(`Group assigned to room ${roomId.trim()}`);
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not assign the room"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={match.roomId ? "Change room" : "Assign a room"}
      description={`${match.students.length} students · ${humanize(match.hostelType)}`}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" form="assign-form" disabled={saving}>
            {saving && <Spinner />} Assign room
          </button>
        </>
      }
    >
      <form id="assign-form" onSubmit={submit} noValidate>
        {error && (
          <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <Field
          label="Room number"
          htmlFor="assign-room"
          hint={rooms.loading ? "Loading rooms…" : `${fits.length.toLocaleString()} rooms in this hostel have ${match.students.length}+ free beds.`}
        >
          <input id="assign-room" className="input" list="fit-rooms" value={roomId} onChange={(e) => setRoomId(e.target.value)} placeholder="e.g. A-104" />
          <datalist id="fit-rooms">
            {fits.slice(0, 300).map((r) => (
              <option key={r.id} value={r.roomNumber}>{`${r.capacity - r.occupiedBeds} free of ${r.capacity}`}</option>
            ))}
          </datalist>
        </Field>
      </form>
    </Modal>
  );
}

function AddMember({ match, matchedIds, onClose, onSaved }) {
  const toast = useToast();
  const students = useApi("/api/warden/all-students", []);
  const [studentId, setStudentId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const eligible = useMemo(() => (s) => !matchedIds.has(String(s.id)) && s.hostelType === match.hostelType, [matchedIds, match.hostelType]);

  const submit = async (e) => {
    e.preventDefault();
    if (!studentId) return setError("Choose a student.");
    setSaving(true);
    setError("");
    try {
      await api.put(`/api/matching/${match._id}/add-student`, { studentId });
      toast.success("Student added to the group");
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not add the student"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Add a roommate"
      description={`Only unmatched students from the ${humanize(match.hostelType).toLowerCase()} are listed.`}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" form="add-member-form" disabled={saving}>
            {saving && <Spinner />} Add to group
          </button>
        </>
      }
    >
      <form id="add-member-form" onSubmit={submit} noValidate>
        {error && (
          <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <Field label="Student" htmlFor="member-picker" error={students.error}>
          <StudentPicker id="member-picker" students={students.data} loading={students.loading} value={studentId} onChange={setStudentId} filter={eligible} />
        </Field>
      </form>
    </Modal>
  );
}

export default function Matches() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi("/api/matching/all", []);
  const [running, setRunning] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [hostel, setHostel] = useState("");
  const [modal, setModal] = useState(null);

  const matches = useMemo(() => data || [], [data]);
  const matchedIds = useMemo(() => new Set(matches.flatMap((m) => m.students.map((s) => String(s._id)))), [matches]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return matches.filter(
      (m) =>
        (!status || m.status === status) &&
        (!hostel || m.hostelType === hostel) &&
        (!s || (m.roomId || "").toLowerCase().includes(s) || m.students.some((x) => x.name?.toLowerCase().includes(s) || x.email?.toLowerCase().includes(s)))
    );
  }, [matches, q, status, hostel]);
  const pager = usePagination(filtered, 20);

  const count = (st) => matches.filter((m) => m.status === st).length;
  const avg = matches.length ? Math.round(matches.reduce((a, m) => a + (m.compatibilityScore || 0), 0) / matches.length) : 0;

  const run = async () => {
    const ok = await toast.confirm({
      title: "Run roommate matching?",
      message: "Every unmatched student with saved preferences will be grouped by hostel and room size. Existing groups aren’t changed.",
      confirmLabel: "Run matching",
    });
    if (!ok) return;
    setRunning(true);
    try {
      const { data: res } = await api.post("/api/matching/run");
      toast.success(res.message);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Matching failed"));
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Roommate matching"
        description="Group compatible students, then give each group a room."
        actions={
          <button className="btn btn-primary" onClick={run} disabled={running}>
            {running ? <Spinner /> : <Play className="h-4 w-4" />} {running ? "Matching…" : "Run matching"}
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="Groups" value={matches.length.toLocaleString()} loading={loading} />
        <StatCard icon={Percent} tone="accent" label="Avg compatibility" value={`${avg}%`} loading={loading} />
        <StatCard icon={CheckCircle2} tone="success" label="Room assigned" value={count("CONFIRMED").toLocaleString()} loading={loading} />
        <StatCard icon={Clock} tone="warning" label="Need action" value={(count("COMPLETE") + count("INCOMPLETE")).toLocaleString()} loading={loading} />
      </div>

      <div className="card mt-6 flex flex-col gap-2 p-4 lg:flex-row lg:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search student or room" className="lg:max-w-xs lg:flex-1" />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select className="input sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="">Any status</option>
            {Object.entries(MATCH_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l} ({count(v)})
              </option>
            ))}
          </select>
          <select className="input sm:w-40" value={hostel} onChange={(e) => setHostel(e.target.value)} aria-label="Hostel">
            <option value="">All hostels</option>
            {HOSTELS.map((h) => (
              <option key={h.value} value={h.value}>
                {h.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="card mt-4 p-5">
          <SkeletonRows rows={6} />
        </div>
      ) : error ? (
        <div className="mt-4">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-4">
          <EmptyState icon={Users} title={matches.length ? "No groups match these filters" : "No roommate groups yet"} description={matches.length ? "Try another search or filter." : "Run matching once students have saved their preferences."} />
        </div>
      ) : (
        <>
          <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {pager.pageItems.map((m) => {
              const size = SIZE[m.roomType] || 2;
              return (
                <li key={m._id} className="card flex flex-col p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={m.status} label={MATCH_LABEL[m.status]} />
                      <span className="text-xs text-ink-3">{humanize(m.hostelType)}</span>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-ink" title="Compatibility score">
                      {m.compatibilityScore}% <span className="font-normal text-ink-3">match</span>
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5 text-ink-2">
                      <BedDouble className="h-4 w-4 text-ink-3" aria-hidden /> {m.roomId ? `Room ${m.roomId}` : "No room yet"}
                    </span>
                    <span className="text-ink-3 tabular-nums">
                      {m.students.length}/{size} members
                    </span>
                  </div>
                  <ul className="mt-3 flex-1 space-y-2">
                    {m.students.map((s) => (
                      <li key={s._id} className="flex items-center gap-2.5">
                        <Avatar name={s.name} size="h-7 w-7 text-[11px]" />
                        <div className="min-w-0">
                          <p className="truncate text-sm text-ink">{s.name}</p>
                          <p className="truncate text-xs text-ink-3">{s.email}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex gap-2 border-t border-line pt-3">
                    {m.students.length < size && (
                      <button className="btn btn-secondary btn-sm flex-1" onClick={() => setModal({ type: "add", match: m })}>
                        <Plus className="h-3.5 w-3.5" /> Add roommate
                      </button>
                    )}
                    <button className="btn btn-primary btn-sm flex-1" onClick={() => setModal({ type: "assign", match: m })}>
                      <BedDouble className="h-3.5 w-3.5" /> {m.roomId ? "Change room" : "Assign room"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="card mt-4">
            <Pagination {...pager} onPage={pager.setPage} noun="groups" />
          </div>
        </>
      )}

      {modal?.type === "assign" && <AssignRoom match={modal.match} onClose={() => setModal(null)} onSaved={reload} />}
      {modal?.type === "add" && <AddMember match={modal.match} matchedIds={matchedIds} onClose={() => setModal(null)} onSaved={reload} />}
    </>
  );
}
