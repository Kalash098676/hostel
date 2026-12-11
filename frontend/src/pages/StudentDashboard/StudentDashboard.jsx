import { AlertCircle, LayoutDashboard, SlidersHorizontal, Star, User, Users } from "lucide-react";
import AppShell from "../../components/layout/AppShell";

const sections = [
  {
    items: [
      { label: "Dashboard", icon: LayoutDashboard, path: "/student-dashboard", end: true },
      { label: "Complaints", icon: AlertCircle, path: "/student-dashboard/complaints" },
      { label: "Feedback", icon: Star, path: "/student-dashboard/feedback" },
    ],
  },
  {
    title: "Roommates",
    items: [
      { label: "Roommate match", icon: Users, path: "/student-dashboard/roommate" },
      { label: "Preferences", icon: SlidersHorizontal, path: "/student-dashboard/preferences" },
    ],
  },
  { title: "Account", items: [{ label: "Profile", icon: User, path: "/student-dashboard/profile" }] },
];

export default function StudentDashboard() {
  return <AppShell sections={sections} homePath="/student-dashboard" profilePath="/student-dashboard/profile" />;
}
