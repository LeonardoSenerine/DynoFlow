import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import type { Role } from '../lib/types';
import { PageSpinner } from '../ui/ui';
import { homeFor, useAuth } from './AuthProvider';

/** Só mostra a tela para quem está logado com um dos papéis permitidos. */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { loading, profile } = useAuth();
  const location = useLocation();

  if (loading) return <PageSpinner />;
  if (!profile) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!profile.role || !roles.includes(profile.role)) {
    return <Navigate to={homeFor(profile.role)} replace />;
  }
  return <>{children}</>;
}

/** Login e cadastro: quem já está logado vai direto para a sua tela. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { loading, profile } = useAuth();
  if (loading) return <PageSpinner />;
  if (profile) return <Navigate to={homeFor(profile.role)} replace />;
  return <>{children}</>;
}
