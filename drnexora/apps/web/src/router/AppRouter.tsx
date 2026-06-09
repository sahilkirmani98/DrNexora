import { Routes, Route, Navigate } from "react-router-dom";
import { Suspense, lazy } from "react";
import { LoginPage }    from "../features/auth/components/LoginPage";
import { ProtectedRoute } from "./ProtectedRoute";
import { PatientsPage } from "../features/patients/components/PatientsPage";
import { useAuthStore } from "../features/auth/store/authStore";

// Lazy-load heavier pages
const DashboardPage    = lazy(() => import("../features/dashboard/components/DashboardPage").then(m => ({ default: m.DashboardPage })));
const ConsultationPage = lazy(() => import("../features/consultation/components/ConsultationPage").then(m => ({ default: m.ConsultationPage })));
const QueuePage        = lazy(() => import("../features/queue/components/QueuePage").then(m => ({ default: m.QueuePage })));
const ReportsPage      = lazy(() => import("../features/reports/components/ReportsPage").then(m => ({ default: m.ReportsPage })));
const ClinicAdminPage  = lazy(() => import("../features/admin/components/ClinicAdminPage").then(m => ({ default: m.ClinicAdminPage })));

function PageLoading() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", color: "#64748B", fontFamily: "system-ui" }}>
      Loading…
    </div>
  );
}

export function AppRouter() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);

  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        {/* Public */}
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />}
        />

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard"                               element={<DashboardPage />} />
          <Route path="/patients"                                element={<PatientsPage />} />
          <Route path="/consultation/:patientId"                 element={<ConsultationPage />} />
          <Route path="/consultation/:patientId/:appointmentId"  element={<ConsultationPage />} />
          {/* Priority 2 routes */}
          <Route path="/queue"   element={<QueuePage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/admin"   element={<ClinicAdminPage />} />
        </Route>

        {/* Default */}
        <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
