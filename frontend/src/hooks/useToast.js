import { useContext } from "react";
import { ToastContext } from "../context/contexts";

/** toast.success(msg) / toast.error(msg) / toast.info(msg); confirm({...}) resolves to true/false. */
export function useToast() {
  return useContext(ToastContext);
}
