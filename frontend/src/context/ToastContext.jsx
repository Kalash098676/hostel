import { useCallback, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { ToastContext } from "./contexts";
import Modal from "../components/ui/Modal";

const ICONS = {
  success: { Icon: CheckCircle2, cls: "text-emerald-600 dark:text-emerald-400" },
  error: { Icon: XCircle, cls: "text-rose-600 dark:text-rose-400" },
  info: { Icon: Info, cls: "text-brand-600 dark:text-brand-300" },
};

/** App-wide toasts + a promise-based confirm dialog (replaces alert()/confirm()). */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const push = useCallback(
    (type, message) => {
      const id = ++nextId.current;
      setToasts((t) => [...t.slice(-3), { id, type, message }]);
      setTimeout(() => dismiss(id), type === "error" ? 6000 : 3500);
    },
    [dismiss]
  );

  const confirm = useCallback(
    (opts) => new Promise((resolve) => setDialog({ ...opts, resolve })),
    []
  );

  const closeDialog = (result) => {
    dialog?.resolve(result);
    setDialog(null);
  };

  const value = useMemo(
    () => ({
      success: (m) => push("success", m),
      error: (m) => push("error", m),
      info: (m) => push("info", m),
      confirm,
    }),
    [push, confirm]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end"
      >
        {toasts.map(({ id, type, message }) => {
          const { Icon, cls } = ICONS[type];
          return (
            <div
              key={id}
              role={type === "error" ? "alert" : "status"}
              className="pointer-events-auto flex w-full max-w-sm animate-pop-in items-start gap-3 rounded-xl border border-line bg-surface p-3.5 pr-2.5 text-sm text-ink shadow-[var(--shadow-pop)]"
            >
              <Icon className={`mt-0.5 h-4.5 w-4.5 shrink-0 ${cls}`} aria-hidden />
              <p className="flex-1 leading-snug">{message}</p>
              <button onClick={() => dismiss(id)} className="icon-btn -my-1 h-7 w-7" aria-label="Dismiss notification">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(dialog)}
        onClose={() => closeDialog(false)}
        title={dialog?.title || "Are you sure?"}
        size="sm"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => closeDialog(false)}>
              Cancel
            </button>
            <button
              className={`btn ${dialog?.tone === "danger" ? "btn-danger" : "btn-primary"}`}
              onClick={() => closeDialog(true)}
              autoFocus
            >
              {dialog?.confirmLabel || "Confirm"}
            </button>
          </>
        }
      >
        <div className="flex gap-3">
          {dialog?.tone === "danger" && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              <AlertTriangle className="h-4.5 w-4.5" aria-hidden />
            </span>
          )}
          <p className="text-sm leading-relaxed text-ink-2">{dialog?.message}</p>
        </div>
      </Modal>
    </ToastContext.Provider>
  );
}
