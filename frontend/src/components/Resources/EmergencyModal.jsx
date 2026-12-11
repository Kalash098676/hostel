import { useState } from "react";
import { Ambulance, Check, Copy, Flame, HeartPulse, Phone, Shield, ShieldAlert, Siren } from "lucide-react";
import api, { getErrorMessage } from "../../api/axios";
import Modal from "../ui/Modal";
import { Spinner } from "../ui";

// National helplines (India). Hostel-specific numbers come from the warden's office.
const CONTACTS = [
  { label: "National emergency", phone: "112", note: "Police, fire and ambulance — one number", icon: Siren },
  { label: "Ambulance", phone: "108", note: "Medical emergencies", icon: Ambulance },
  { label: "Police", phone: "100", note: "Police control room", icon: Shield },
  { label: "Fire", phone: "101", note: "Fire and rescue", icon: Flame },
  { label: "Anti-ragging helpline", phone: "1800-180-5522", note: "UGC, toll-free, 24×7", icon: ShieldAlert },
];

export default function EmergencyModal({ isOpen, onClose }) {
  const [copied, setCopied] = useState(null);
  const [sos, setSos] = useState({ state: "idle", error: "" }); // idle | sending | sent | failed

  const copy = async (phone) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopied(phone);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied(null);
    }
  };

  const sendSos = async () => {
    setSos({ state: "sending", error: "" });
    try {
      await api.post("/api/notification/sos");
      setSos({ state: "sent", error: "" });
    } catch (err) {
      setSos({ state: "failed", error: getErrorMessage(err, "The alert could not be sent") });
    }
  };

  return (
    <Modal open={isOpen} onClose={onClose} title="Emergency help" description="Alert your warden, or call a helpline directly." size="lg">
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-500/25 dark:bg-rose-500/10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-rose-800 dark:text-rose-200">Need help right now?</p>
            <p className="mt-0.5 text-sm text-rose-700 dark:text-rose-300">
              SOS sends your name and room to every warden immediately.
            </p>
          </div>
          <button className="btn btn-danger btn-lg shrink-0" onClick={sendSos} disabled={sos.state === "sending" || sos.state === "sent"}>
            {sos.state === "sending" ? <Spinner /> : sos.state === "sent" ? <Check className="h-4 w-4" /> : <Siren className="h-4 w-4" />}
            {sos.state === "sending" ? "Sending…" : sos.state === "sent" ? "SOS sent to warden" : "Send SOS"}
          </button>
        </div>
        {sos.state === "failed" && (
          <p className="mt-3 text-sm font-medium text-rose-700 dark:text-rose-300" role="alert">
            {sos.error}. Call 112 now if you are in danger.
          </p>
        )}
      </div>

      <h3 className="mt-6 mb-3 text-sm font-semibold text-ink">Helplines</h3>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {CONTACTS.map(({ label, phone, note, icon: Icon }) => (
          <li key={phone} className="flex items-center gap-3 rounded-xl border border-line p-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-2">
              <Icon className="h-4.5 w-4.5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">{label}</p>
              <p className="truncate text-xs text-ink-3">{note}</p>
            </div>
            <button className="icon-btn h-8 w-8" onClick={() => copy(phone)} aria-label={`Copy ${label} number`}>
              {copied === phone ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </button>
            <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="btn btn-secondary btn-sm font-mono">
              <Phone className="h-3.5 w-3.5" /> {phone}
            </a>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex gap-3 rounded-xl bg-surface-2 p-3.5">
          <HeartPulse className="mt-0.5 h-5 w-5 shrink-0 text-ink-2" aria-hidden />
          <p className="text-sm text-ink-2">
            <span className="font-medium text-ink">Medical:</span> tell the nearest warden, then call 108.
          </p>
        </div>
        <div className="flex gap-3 rounded-xl bg-surface-2 p-3.5">
          <Flame className="mt-0.5 h-5 w-5 shrink-0 text-ink-2" aria-hidden />
          <p className="text-sm text-ink-2">
            <span className="font-medium text-ink">Fire:</span> raise the alarm, avoid lifts, go to the assembly point.
          </p>
        </div>
      </div>
    </Modal>
  );
}
