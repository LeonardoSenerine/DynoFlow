const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatMoney(value: number): string {
  // "R$ 1.234,56" com espaço comum (o Intl usa espaço inseparável).
  return currency.format(value).replace(/ /g, ' ');
}

const two = (n: number) => String(n).padStart(2, '0');

/** 04/12/2026  •  14:30 */
export function formatDateTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()}  •  ${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** Lê "1.234,56", "1234.56" ou "12,5" como número. */
export function parseDecimal(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = trimmed.includes(',')
    ? trimmed.replace(/\./g, '').replace(',', '.')
    : trimmed;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

export function normalizePlate(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Aceita o modelo antigo (ABC1234) e o Mercosul (ABC1D23). */
export function isValidPlate(value: string): boolean {
  return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(normalizePlate(value));
}

/** Data local (yyyy-mm-dd) para <input type="date">. */
export function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
