import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider, homeFor, useAuth } from './auth/AuthProvider';
import { GuestOnly, RequireRole } from './auth/RequireRole';
import type { Role } from './lib/types';
import { LoginPage } from './pages/LoginPage';
import { pages } from './routes';
import { AppShell } from './ui/AppShell';
import { ToastProvider } from './ui/Toast';
import { PageSpinner } from './ui/ui';

const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);

function Home() {
  const { loading, profile } = useAuth();
  if (loading) return <PageSpinner />;
  return <Navigate to={homeFor(profile?.role)} replace />;
}

const staff: Role[] = ['operador', 'admin'];
const only = (roles: Role[], element: ReactNode) => (
  <RequireRole roles={roles}>{element}</RequireRole>
);

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageSpinner />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
              <Route path="/cadastro" element={<GuestOnly><RegisterPage /></GuestOnly>} />

              <Route element={only(['admin', 'operador', 'cliente'], <AppShell />)}>
                <Route path="/painel" element={only(staff, <pages.overview />)} />
                <Route path="/operador" element={only(staff, <pages.orders />)} />
                <Route path="/operador/ordens/:id" element={only(staff, <pages.orderDetail />)} />
                <Route path="/operador/dinamometro" element={only(staff, <pages.dyno />)} />
                <Route path="/operador/historico" element={only(staff, <pages.history />)} />

                <Route path="/admin" element={<Navigate to="/painel" replace />} />
                <Route path="/admin/pendentes" element={only(['admin'], <pages.pending />)} />
                <Route path="/admin/orcamentos" element={only(['admin'], <pages.budgets />)} />
                <Route path="/admin/financeiro" element={only(['admin'], <pages.finance />)} />

                <Route path="/cliente" element={only(['cliente', 'admin'], <pages.newOrder />)} />
                <Route
                  path="/cliente/agendamentos"
                  element={only(['cliente', 'admin'], <pages.myOrders />)}
                />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
