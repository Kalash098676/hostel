import {
  AlertCircle, BarChart3, BedDouble, Bell, LayoutDashboard, Settings, ShieldCheck, Star,
  User, UserCheck, UserCog, Users, UtensilsCrossed,
} from "lucide-react";
import AppShell from "../../components/layout/AppShell";
import { useAuth } from "../../hooks/useAuth";

const sections = [
  { items: [{ label: "Dashboard", icon: LayoutDashboard, path: "/warden-dashboard", end: true }] },
  {
    title: "Residents",
    items: [
      { label: "Students", icon: Users, path: "/warden-dashboard/students" },
      { label: "Rooms", icon: BedDouble, path: "/warden-dashboard/rooms" },
      { label: "Roommate match", icon: UserCheck, path: "/warden-dashboard/matches" },
      { label: "Visitor passes", icon: ShieldCheck, path: "/warden-dashboard/visitor-passes" },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Complaints", icon: AlertCircle, path: "/warden-dashboard/complaints" },
      { label: "Mess menu", icon: UtensilsCrossed, path: "/warden-dashboard/menu" },
      { label: "Feedback", icon: Star, path: "/warden-dashboard/feedback" },
      { label: "Announcements", icon: Bell, path: "/warden-dashboard/notifications" },
      { label: "Staff", icon: UserCog, path: "/warden-dashboard/staff" },
    ],
  },
  { title: "Insights", items: [{ label: "Reports", icon: BarChart3, path: "/warden-dashboard/reports" }] },
  {
    title: "Account",
    items: [
      { label: "Profile", icon: User, path: "/warden-dashboard/profile" },
      { label: "Settings", icon: Settings, path: "/warden-dashboard/settings" },
    ],
  },
];

export default function WardenDashboard() {
  const { user } = useAuth();
  return (
    <AppShell
      sections={sections}
      homePath="/warden-dashboard"
      profilePath="/warden-dashboard/profile"
      tag={user?.role === "ROLE_STAFF" ? "Staff" : "Admin"}
    />
  );
}
