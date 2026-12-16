/**
 * The seed is frozen at one "as of" date so the alert set is deterministic:
 * the same URL produces the same alerts today and next month.
 */
export const AS_OF = '2026-12-01';

const DAY = 86_400_000;

export function offset(days: number): string {
  return new Date(Date.parse(`${AS_OF}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
}

export function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${m}/${d}/${y.slice(2)}`;
}

export function fmtMoney(n: number | null): string {
  if (n == null) return '—';
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}
