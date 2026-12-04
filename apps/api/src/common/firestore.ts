import { Timestamp } from 'firebase-admin/firestore';

/** Converte Timestamp do Firestore em texto ISO para o JSON da API. */
export function toIso(value: unknown): string | null {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return null;
}

export function toText(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

export function toNumber(value: unknown, fallback = 0): number {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

/** Ordena por data (ISO); itens sem data vão para o fim. */
export function byDate<T>(pick: (item: T) => string | null, desc = false) {
  return (a: T, b: T) => {
    const da = pick(a);
    const db = pick(b);
    if (!da && !db) return 0;
    if (!da) return 1;
    if (!db) return -1;
    return desc ? db.localeCompare(da) : da.localeCompare(db);
  };
}
