import type { BudgetStatus, OrderStatus } from './types';

export const orderStatus: Record<OrderStatus, { label: string; color: string }> = {
  pendente: { label: 'Pendente', color: 'var(--orange)' },
  aprovado: { label: 'Aprovado', color: 'var(--green)' },
  recusado: { label: 'Recusado', color: 'var(--red)' },
};

export const budgetStatus: Record<BudgetStatus, { label: string; color: string }> = {
  awaitingValues: { label: 'Aguardando valores', color: 'var(--text-2)' },
  waitingClient: { label: 'Aguardando cliente', color: 'var(--orange)' },
  approved: { label: 'Aprovado', color: 'var(--green)' },
};

const dayFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit' });
const monthFormat = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const weekdayTime = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const longDate = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export function dateParts(iso: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return {
    day: dayFormat.format(date),
    month: monthFormat.format(date).replace('.', ''),
    weekdayTime: weekdayTime.format(date).replace('.', ''),
  };
}

export function todayLabel() {
  const text = longDate.format(new Date());
  return text.charAt(0).toUpperCase() + text.slice(1);
}
