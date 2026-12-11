import { createContext } from "react";

// Context objects live in their own module so provider files only export components
// (keeps React Fast Refresh happy) and hooks can import them without cycles.
export const AuthContext = createContext(null);
export const ThemeContext = createContext(null);
export const ToastContext = createContext(null);
