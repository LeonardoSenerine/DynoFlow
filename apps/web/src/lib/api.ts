import { auth } from './firebase';
import type {
  Budget,
  DynoReport,
  Order,
  OrderStatus,
  Overview,
  Piece,
  UserProfile,
} from './types';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  if (options.auth !== false) {
    const token = await auth.currentUser?.getIdToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(
      'Sem conexão com o servidor. Verifique a internet e tente de novo.',
      0,
    );
  }

  const text = await response.text();
  const data = text ? safeJson(text) : null;

  if (!response.ok) {
    throw new ApiError(errorMessage(data, response.status), response.status);
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** O NestJS devolve { message: string | string[] }. */
function errorMessage(data: unknown, status: number): string {
  const message = (data as { message?: unknown } | null)?.message;
  if (Array.isArray(message) && message.length) return String(message[0]);
  if (typeof message === 'string' && message) return message;
  if (status >= 500) return 'Erro no servidor. Tente novamente.';
  return 'Não foi possível concluir. Tente novamente.';
}

export const api = {
  register: (body: {
    displayName: string;
    email: string;
    phoneNumber: string;
    role: 'cliente' | 'operador';
    vehiclePlate?: string;
    password: string;
  }) =>
    request<{ message: string }>('/auth/register', {
      method: 'POST',
      body,
      auth: false,
    }),

  me: () => request<UserProfile>('/users/me'),
  pendingUsers: () => request<UserProfile[]>('/users/pending'),
  pendingCount: () => request<{ count: number }>('/users/pending/count'),
  reviewUser: (
    uid: string,
    body: { decision: 'aprovar' | 'recusar'; role?: 'cliente' | 'operador' },
  ) =>
    request<UserProfile>(`/users/${encodeURIComponent(uid)}/review`, {
      method: 'PATCH',
      body,
    }),

  createOrder: (body: {
    nomeCliente: string;
    modeloCarro: string;
    placa: string;
    tipoCombustivel: string;
    servicoExecutar: string;
    dataAgendamento: string;
  }) => request<Order>('/orders', { method: 'POST', body }),
  myOrders: () => request<Order[]>('/orders/mine'),
  orders: (status?: OrderStatus) =>
    request<Order[]>(status ? `/orders?status=${status}` : '/orders'),
  order: (id: string) => request<Order>(`/orders/${encodeURIComponent(id)}`),
  updateOrderStatus: (id: string, status: 'aprovado' | 'recusado') =>
    request<Order>(`/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
  saveBudget: (
    id: string,
    body: { valorMaoDeObra: number; pecasUtilizadas: Piece[] },
  ) =>
    request<Order>(`/orders/${encodeURIComponent(id)}/budget`, {
      method: 'PUT',
      body,
    }),

  budgets: () => request<Budget[]>('/budgets'),
  sendBudget: (id: string) =>
    request<Budget>(`/budgets/${encodeURIComponent(id)}/send`, {
      method: 'PATCH',
    }),

  overview: () => request<Overview>('/stats/overview'),

  dynoReports: () => request<DynoReport[]>('/dyno-reports'),
  createDynoReport: (body: {
    vehicle?: string;
    plate?: string;
    maxPower: number;
    maxTorque: number;
    peakRpm: number;
    fileName?: string;
  }) => request<DynoReport>('/dyno-reports', { method: 'POST', body }),
};
