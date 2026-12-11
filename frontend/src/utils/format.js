/** Dashboard a signed-in user belongs on. */
export const homeFor = (role) => (role === "ROLE_STUDENT" ? "/student-dashboard" : "/warden-dashboard");

export const isWarden = (user) => user?.role === "ROLE_WARDEN";

/** "BOYS_HOSTEL" -> "Boys hostel", "IN_PROGRESS" -> "In progress" */
export const humanize = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const s = String(value).replace(/_/g, " ").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const formatDate = (value, opts = { day: "numeric", month: "short", year: "numeric" }) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString("en-IN", opts);
};

export const formatDateTime = (value) =>
  formatDate(value, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** "3h ago", "2d ago", or a date for anything older than a week. */
export const timeAgo = (value) => {
  if (!value) return "";
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(value);
};

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export const HOSTELS = [
  { value: "BOYS_HOSTEL", label: "Boys hostel" },
  { value: "GIRLS_HOSTEL", label: "Girls hostel" },
];

export const BRANCHES = [
  "Computer Science", "Information Technology", "Electronics", "Electrical", "Mechanical", "Civil", "Chemical",
  "Biotechnology", "Data Science", "Artificial Intelligence", "Aerospace", "Mathematics & Computing", "Other",
];

export const GENDERS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

export const YEAR_LABEL = { 1: "1st year", 2: "2nd year", 3: "3rd year", 4: "4th year" };

/**
 * Build and download a CSV. Values are quoted and quotes doubled, and the file
 * goes through a Blob (a data: URI breaks on '#' and large files).
 */
export function downloadCsv(filename, rows) {
  const esc = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(esc).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
