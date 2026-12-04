export const ROLES = ['admin', 'operador', 'cliente'] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = ['pendente', 'liberado', 'recusado'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/**
 * O app antigo gravou papéis em português e em inglês
 * ("operator", "client"). Tudo vira o nome em português.
 */
export function normalizeRole(value: unknown): Role | null {
  switch (String(value ?? '').trim().toLowerCase()) {
    case 'admin':
      return 'admin';
    case 'operador':
    case 'operator':
      return 'operador';
    case 'cliente':
    case 'client':
      return 'cliente';
    default:
      return null;
  }
}

export function normalizeStatus(value: unknown): UserStatus {
  const status = String(value ?? '').trim().toLowerCase();
  return (USER_STATUSES as readonly string[]).includes(status)
    ? (status as UserStatus)
    : 'pendente';
}
