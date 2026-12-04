import { lazy } from 'react';
import type { Role } from './lib/types';
import type { IconName } from './ui/Icon';

// Cada tela é baixada só quando é aberta (ou quando o mouse passa no menu).
const loaders = {
  overview: () => import('./pages/OverviewPage'),
  orders: () => import('./pages/OperatorHomePage'),
  orderDetail: () => import('./pages/OrderDetailPage'),
  dyno: () => import('./pages/DynoTestPage'),
  history: () => import('./pages/DynoHistoryPage'),
  pending: () => import('./pages/PendingUsersPage'),
  budgets: () => import('./pages/BudgetsPage'),
  finance: () => import('./pages/AdminDashboardPage'),
  newOrder: () => import('./pages/ClientAppointmentPage'),
  myOrders: () => import('./pages/MyOrdersPage'),
};

type PageKey = keyof typeof loaders;

export const pages = {
  overview: lazy(() => loaders.overview().then((m) => ({ default: m.OverviewPage }))),
  orders: lazy(() => loaders.orders().then((m) => ({ default: m.OperatorHomePage }))),
  orderDetail: lazy(() => loaders.orderDetail().then((m) => ({ default: m.OrderDetailPage }))),
  dyno: lazy(() => loaders.dyno().then((m) => ({ default: m.DynoTestPage }))),
  history: lazy(() => loaders.history().then((m) => ({ default: m.DynoHistoryPage }))),
  pending: lazy(() => loaders.pending().then((m) => ({ default: m.PendingUsersPage }))),
  budgets: lazy(() => loaders.budgets().then((m) => ({ default: m.BudgetsPage }))),
  finance: lazy(() => loaders.finance().then((m) => ({ default: m.AdminDashboardPage }))),
  newOrder: lazy(() => loaders.newOrder().then((m) => ({ default: m.ClientAppointmentPage }))),
  myOrders: lazy(() => loaders.myOrders().then((m) => ({ default: m.MyOrdersPage }))),
};

export function prefetch(key: PageKey) {
  void loaders[key]();
}

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  page: PageKey;
  /** Mostra a contagem de cadastros pendentes. */
  badge?: 'pending';
}

export interface NavGroup {
  heading: string;
  items: NavItem[];
}

const operation: NavGroup = {
  heading: 'Operação',
  items: [
    { to: '/painel', label: 'Visão geral', icon: 'dashboard', page: 'overview' },
    { to: '/operador', label: 'Agendamentos', icon: 'list', page: 'orders' },
    { to: '/operador/dinamometro', label: 'Teste de dinamômetro', icon: 'speed', page: 'dyno' },
    { to: '/operador/historico', label: 'Histórico de testes', icon: 'history', page: 'history' },
  ],
};

const admin: NavGroup = {
  heading: 'Administração',
  items: [
    { to: '/admin/pendentes', label: 'Cadastros', icon: 'users', page: 'pending', badge: 'pending' },
    { to: '/admin/orcamentos', label: 'Orçamentos', icon: 'receipt', page: 'budgets' },
    { to: '/admin/financeiro', label: 'Financeiro', icon: 'chart', page: 'finance' },
  ],
};

const client: NavGroup = {
  heading: 'Agendamentos',
  items: [
    { to: '/cliente', label: 'Novo agendamento', icon: 'calendarAdd', page: 'newOrder' },
    { to: '/cliente/agendamentos', label: 'Meus agendamentos', icon: 'list', page: 'myOrders' },
  ],
};

export function navFor(role: Role | null | undefined): NavGroup[] {
  if (role === 'admin') return [operation, admin];
  if (role === 'operador') return [operation];
  if (role === 'cliente') return [client];
  return [];
}

/** Título da aba do navegador para cada endereço. */
export function titleFor(pathname: string): string {
  if (pathname.startsWith('/operador/ordens/')) return 'Detalhe da ordem';
  const all = [operation, admin, client].flatMap((group) => group.items);
  const match = all.find((item) => item.to === pathname);
  if (match) return match.label;
  if (pathname === '/login') return 'Entrar';
  if (pathname === '/cadastro') return 'Criar conta';
  return 'Dyno Flow';
}
