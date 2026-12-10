import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import ProtectedRoute from "./components/ProtectedRoute";
import { PageLoader } from "./components/ui";
import Landing from "./pages/Landing/Landing";
import Login from "./pages/Login/Login";
import SignUp from "./pages/SignUp/SignUp";
import NotFound from "./pages/NotFound";

// Dashboards are split into their own chunks so the landing page loads fast.
const StudentDashboard = lazy(() => import("./pages/StudentDashboard/StudentDashboard"));
const Overview = lazy(() => import("./pages/StudentDashboard/Overview"));
const Complaints = lazy(() => import("./pages/StudentDashboard/Complaints"));
const Feedback = lazy(() => import("./pages/StudentDashboard/Feedback"));
const Preferences = lazy(() => import("./pages/StudentDashboard/Preferences"));
const RoommateMatch = lazy(() => import("./pages/StudentDashboard/RoommateMatch"));
const Profile = lazy(() => import("./pages/StudentDashboard/Profile"));

const WardenDashboard = lazy(() => import("./pages/WardenDashboard/WardenDashboard"));
const WardenOverview = lazy(() => import("./pages/WardenDashboard/WardenOverview"));
const Students = lazy(() => import("./pages/WardenDashboard/Students"));
const Rooms = lazy(() => import("./pages/WardenDashboard/Rooms"));
const Matches = lazy(() => import("./pages/WardenDashboard/Matches"));
const WardenComplaints = lazy(() => import("./pages/WardenDashboard/WardenComplaints"));
const Staff = lazy(() => import("./pages/WardenDashboard/Staff"));
const VisitorPasses = lazy(() => import("./pages/WardenDashboard/VisitorPasses"));
const ManageMenu = lazy(() => import("./pages/WardenDashboard/ManageMenu"));
const WardenFeedback = lazy(() => import("./pages/WardenDashboard/WardenFeedback"));
const WardenNotifications = lazy(() => import("./pages/WardenDashboard/WardenNotifications"));
const WardenReports = lazy(() => import("./pages/WardenDashboard/WardenReports"));
const WardenSettings = lazy(() => import("./pages/WardenDashboard/WardenSettings"));
const WardenProfile = lazy(() => import("./pages/WardenDashboard/WardenProfile"));

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<SignUp />} />

                <Route
                  path="/student-dashboard"
                  element={
                    <ProtectedRoute allowedRoles={["ROLE_STUDENT"]}>
                      <StudentDashboard />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Overview />} />
                  <Route path="complaints" element={<Complaints />} />
                  <Route path="feedback" element={<Feedback />} />
                  <Route path="preferences" element={<Preferences />} />
                  <Route path="roommate" element={<RoommateMatch />} />
                  <Route path="profile" element={<Profile />} />
                </Route>

                <Route
                  path="/warden-dashboard"
                  element={
                    <ProtectedRoute allowedRoles={["ROLE_WARDEN", "ROLE_STAFF"]}>
                      <WardenDashboard />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<WardenOverview />} />
                  <Route path="students" element={<Students />} />
                  <Route path="rooms" element={<Rooms />} />
                  <Route path="matches" element={<Matches />} />
                  <Route path="complaints" element={<WardenComplaints />} />
                  <Route path="staff" element={<Staff />} />
                  <Route path="visitor-passes" element={<VisitorPasses />} />
                  <Route path="menu" element={<ManageMenu />} />
                  <Route path="feedback" element={<WardenFeedback />} />
                  <Route path="notifications" element={<WardenNotifications />} />
                  <Route path="reports" element={<WardenReports />} />
                  <Route path="settings" element={<WardenSettings />} />
                  <Route path="profile" element={<WardenProfile />} />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
