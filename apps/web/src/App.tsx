import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider, homeFor, useAuth } from './auth/AuthProvider';
import { GuestOnly, RequireRole } from './auth/RequireRole';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { ClientAppointmentPage } from './pages/ClientAppointmentPage';
import { DynoHistoryPage } from './pages/DynoHistoryPage';
import { DynoTestPage } from './pages/DynoTestPage';
import { LoginPage } from './pages/LoginPage';
import { OperatorHomePage } from './pages/OperatorHomePage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { PendingUsersPage } from './pages/PendingUsersPage';
import { RegisterPage } from './pages/RegisterPage';
import { ToastProvider } from './ui/Toast';
import { PageSpinner } from './ui/ui';

function Home() {
  const { loading, profile } = useAuth();
  if (loading) return <PageSpinner />;
  return <Navigate to={homeFor(profile?.role)} replace />;
}

const staff = ['operador', 'admin'] as const;

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
            <Route path="/cadastro" element={<GuestOnly><RegisterPage /></GuestOnly>} />

            <Route
              path="/cliente"
              element={<RequireRole roles={['cliente', 'admin']}><ClientAppointmentPage /></RequireRole>}
            />

            <Route path="/operador" element={<RequireRole roles={[...staff]}><OperatorHomePage /></RequireRole>} />
            <Route
              path="/operador/ordens/:id"
              element={<RequireRole roles={[...staff]}><OrderDetailPage /></RequireRole>}
            />
            <Route
              path="/operador/dinamometro"
              element={<RequireRole roles={[...staff]}><DynoTestPage /></RequireRole>}
            />
            <Route
              path="/operador/historico"
              element={<RequireRole roles={[...staff]}><DynoHistoryPage /></RequireRole>}
            />

            <Route path="/admin" element={<RequireRole roles={['admin']}><AdminDashboardPage /></RequireRole>} />
            <Route
              path="/admin/pendentes"
              element={<RequireRole roles={['admin']}><PendingUsersPage /></RequireRole>}
            />
            <Route
              path="/admin/orcamentos"
              element={<RequireRole roles={['admin']}><BudgetsPage /></RequireRole>}
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
