import { useMemo, useState } from "react";
import { BedDouble, DoorOpen, Pencil, Plus, Trash2, UserPlus, Wrench } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { usePagination } from "../../hooks/usePagination";
import { useToast } from "../../hooks/useToast";
import Modal from "../../components/ui/Modal";
import StudentPicker from "../../components/ui/StudentPicker";
import { EmptyState, ErrorState, Field, PageHeader, Pagination, SearchInput, SkeletonRows, Spinner, StatCard, StatusBadge } from "../../components/ui";
import { HOSTELS, humanize, isWarden } from "../../utils/format";

function RoomForm({ room, blocks, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(room);
  const [f, setF] = useState({
    roomNumber: room?.roomNumber || "",
    block: room?.block || blocks[0] || "A",
    floor: String(room?.floor ?? 1),
    capacity: String(room?.capacity ?? 2),
    hostelType: room?.hostelType || "BOYS_HOSTEL",
    status: room?.status === "MAINTENANCE" ? "MAINTENANCE" : "AVAILABLE",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.roomNumber.trim()) return setError("Enter a room number.");
    const capacity = Number(f.capacity);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10) return setError("Capacity must be between 1 and 10 beds.");
    setSaving(true);
    setError("");
    const body = { roomNumber: f.roomNumber.trim(), block: f.block, floor: Number(f.floor), capacity, hostelType: f.hostelType };
    try {
      if (editing) await api.put(`/api/warden/rooms/${room.id}`, { ...body, status: f.status });
      else await api.post("/api/warden/rooms", body);
      toast.success(editing ? `Room ${body.roomNumber} updated` : `Room ${body.roomNumber} added`);
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save the room"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? `Edit room ${room.roomNumber}` : "Add a room"}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" form="room-form" disabled={saving}>
            {saving && <Spinner />} {editing ? "Save changes" : "Add room"}
          </button>
        </>
      }
    >
      <form id="room-form" onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Field label="Room number" htmlFor="r-num" className="col-span-2 sm:col-span-1">
            <input id="r-num" className="input" value={f.roomNumber} onChange={set("roomNumber")} placeholder="e.g. A-104" maxLength={20} required />
          </Field>
          <Field label="Hostel" htmlFor="r-hostel" className="col-span-2 sm:col-span-1">
            <select id="r-hostel" className="input" value={f.hostelType} onChange={set("hostelType")}>
              {HOSTELS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Block" htmlFor="r-block">
            <input id="r-block" className="input uppercase" list="block-options" value={f.block} onChange={set("block")} maxLength={3} />
            <datalist id="block-options">
              {blocks.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </Field>
          <Field label="Floor" htmlFor="r-floor">
            <input id="r-floor" type="number" min="0" max="50" className="input" value={f.floor} onChange={set("floor")} />
          </Field>
          <Field label="Beds" htmlFor="r-cap" hint={editing ? `Can’t go below current occupants (${room.occupiedBeds}).` : undefined}>
            <input id="r-cap" type="number" min={editing ? Math.max(1, room.occupiedBeds) : 1} max="10" className="input" value={f.capacity} onChange={set("capacity")} />
          </Field>
          {editing && (
            <Field label="Status" htmlFor="r-status">
              <select id="r-status" className="input" value={f.status} onChange={set("status")}>
                <option value="AVAILABLE">In service</option>
                <option value="MAINTENANCE">Under maintenance</option>
              </select>
            </Field>
          )}
        </div>
      </form>
    </Modal>
  );
}

function AllocateForm({ rooms, presetRoom, onClose, onSaved }) {
  const toast = useToast();
  const students = useApi("/api/warden/all-students", []);
  const [studentId, setStudentId] = useState("");
  const [roomNumber, setRoomNumber] = useState(presetRoom || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const student = (students.data || []).find((s) => s.id === studentId);
  const openRooms = useMemo(
    () => rooms.filter((r) => r.status !== "MAINTENANCE" && r.occupiedBeds < r.capacity && (!student || r.hostelType === student.hostelType)),
    [rooms, student]
  );

  const submit = async (e) => {
    e.preventDefault();
    if (!studentId || !roomNumber.trim()) return setError("Choose a student and a room.");
    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/api/warden/rooms/allocate", { studentId, roomNumber: roomNumber.trim() });
      toast.success(data.message);
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Allocation failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={presetRoom ? `Allocate a bed in ${presetRoom}` : "Allocate a room"}
      description="Moving a student frees their previous bed automatically."
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" form="allocate-form" disabled={saving}>
            {saving && <Spinner />} Allocate
          </button>
        </>
      }
    >
      <form id="allocate-form" onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <Field label="Student" htmlFor="alloc-student" error={students.error}>
          <StudentPicker id="alloc-student" students={students.data} loading={students.loading} value={studentId} onChange={setStudentId} />
        </Field>
        <Field
          label="Room"
          htmlFor="alloc-room"
          hint={student ? `${openRooms.length.toLocaleString()} rooms with free beds in the ${humanize(student.hostelType).toLowerCase()}.` : "Type to search rooms with free beds."}
        >
          <input id="alloc-room" className="input" list="open-rooms" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} placeholder="e.g. A-104" disabled={Boolean(presetRoom)} />
          <datalist id="open-rooms">
            {openRooms.slice(0, 300).map((r) => (
              <option key={r.id} value={r.roomNumber}>{`${humanize(r.hostelType)} · ${r.occupiedBeds}/${r.capacity} beds`}</option>
            ))}
          </datalist>
        </Field>
      </form>
    </Modal>
  );
}

export default function Rooms() {
  const toast = useToast();
  const { user } = useAuth();
  const { data, loading, error, reload, setData } = useApi("/api/warden/rooms", []);
  const [q, setQ] = useState("");
  const [hostel, setHostel] = useState("");
  const [block, setBlock] = useState("");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState(null); // {type:"room", room} | {type:"allocate", room}

  const rooms = useMemo(() => data || [], [data]);
  const blocks = useMemo(() => [...new Set(rooms.map((r) => r.block))].sort(), [rooms]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rooms.filter(
      (r) =>
        (!s || r.roomNumber.toLowerCase().includes(s) || r.occupants.some((o) => o.name.toLowerCase().includes(s))) &&
        (!hostel || r.hostelType === hostel) &&
        (!block || r.block === block) &&
        (!status || r.status === status)
    );
  }, [rooms, q, hostel, block, status]);
  const pager = usePagination(filtered, 24);

  const totals = useMemo(
    () =>
      rooms.reduce(
        (t, r) => ({ beds: t.beds + r.capacity, used: t.used + r.occupiedBeds, available: t.available + (r.status === "AVAILABLE" ? 1 : 0), maintenance: t.maintenance + (r.status === "MAINTENANCE" ? 1 : 0) }),
        { beds: 0, used: 0, available: 0, maintenance: 0 }
      ),
    [rooms]
  );

  const remove = async (room) => {
    const ok = await toast.confirm({ title: `Delete room ${room.roomNumber}?`, message: "Only empty rooms can be deleted. This can’t be undone.", confirmLabel: "Delete room", tone: "danger" });
    if (!ok) return;
    try {
      await api.delete(`/api/warden/rooms/${room.id}`);
      setData((list) => list.filter((r) => r.id !== room.id));
      toast.success(`Room ${room.roomNumber} deleted`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the room"));
    }
  };

  const select = (label, value, onChange, options) => (
    <select className="input sm:w-40" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      <option value="">{label}</option>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <PageHeader
        title="Rooms"
        description="Capacity, occupancy and allocation for every room."
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => setModal({ type: "room" })}>
              <Plus className="h-4 w-4" /> Add room
            </button>
            <button className="btn btn-primary" onClick={() => setModal({ type: "allocate" })}>
              <UserPlus className="h-4 w-4" /> Allocate
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={DoorOpen} label="Rooms" value={rooms.length.toLocaleString()} loading={loading} />
        <StatCard icon={BedDouble} tone="success" label="Beds occupied" value={`${totals.used.toLocaleString()} / ${totals.beds.toLocaleString()}`} loading={loading} />
        <StatCard icon={DoorOpen} tone="accent" label="With free beds" value={totals.available.toLocaleString()} loading={loading} />
        <StatCard icon={Wrench} tone="warning" label="Maintenance" value={totals.maintenance.toLocaleString()} loading={loading} />
      </div>

      <div className="card mt-6 flex flex-col gap-2 p-4 lg:flex-row lg:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search room or occupant" className="lg:max-w-xs lg:flex-1" />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          {select("All hostels", hostel, setHostel, HOSTELS.map((h) => [h.value, h.label]))}
          {select("All blocks", block, setBlock, blocks.map((b) => [b, `Block ${b}`]))}
          {select("Any status", status, setStatus, [["AVAILABLE", "Available"], ["FULL", "Full"], ["MAINTENANCE", "Maintenance"]])}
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
          <EmptyState icon={BedDouble} title={rooms.length ? "No rooms match these filters" : "No rooms yet"} description={rooms.length ? "Try another search or clear the filters." : "Add your first room to start allocating beds."} />
        </div>
      ) : (
        <>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pager.pageItems.map((room) => {
              const pct = Math.round((room.occupiedBeds / room.capacity) * 100);
              const canAllocate = room.status === "AVAILABLE";
              return (
                <li key={room.id} className="card flex flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">Room {room.roomNumber}</p>
                      <p className="text-xs text-ink-3">
                        {humanize(room.hostelType)} · Block {room.block} · Floor {room.floor}
                      </p>
                    </div>
                    <StatusBadge status={room.status} />
                  </div>
                  <div className="mt-4" title={`${room.occupiedBeds} of ${room.capacity} beds occupied`}>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-ink-3">Beds</span>
                      <span className="tabular-nums text-ink">
                        {room.occupiedBeds} / {room.capacity}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-viz-track">
                      <div className="h-full rounded-full bg-viz" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <ul className="mt-3 flex-1 space-y-1 text-sm">
                    {room.occupants.length ? (
                      room.occupants.map((o) => (
                        <li key={o.id} className="flex justify-between gap-2 truncate">
                          <span className="truncate text-ink-2">{o.name}</span>
                          <span className="shrink-0 text-xs text-ink-3">Y{o.year}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-ink-3">Empty</li>
                    )}
                  </ul>
                  <div className="mt-4 flex gap-1 border-t border-line pt-3">
                    <button className="btn btn-secondary btn-sm flex-1" disabled={!canAllocate} onClick={() => setModal({ type: "allocate", room })}>
                      <UserPlus className="h-3.5 w-3.5" /> Allocate
                    </button>
                    <button className="icon-btn h-8 w-8" onClick={() => setModal({ type: "room", room })} aria-label={`Edit room ${room.roomNumber}`} title="Edit">
                      <Pencil className="h-4 w-4" />
                    </button>
                    {isWarden(user) && (
                      <button
                        className="icon-btn h-8 w-8 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                        onClick={() => remove(room)}
                        disabled={room.occupiedBeds > 0}
                        aria-label={`Delete room ${room.roomNumber}`}
                        title={room.occupiedBeds > 0 ? "Move occupants out before deleting" : "Delete"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="card mt-4">
            <Pagination {...pager} onPage={pager.setPage} noun="rooms" />
          </div>
        </>
      )}

      {modal?.type === "room" && <RoomForm room={modal.room} blocks={blocks} onClose={() => setModal(null)} onSaved={reload} />}
      {modal?.type === "allocate" && <AllocateForm rooms={rooms} presetRoom={modal.room?.roomNumber} onClose={() => setModal(null)} onSaved={reload} />}
    </>
  );
}
