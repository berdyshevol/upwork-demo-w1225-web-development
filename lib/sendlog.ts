import { cookies } from 'next/headers';

/**
 * The send log is visitor-written state, so it lives in the visitor's cookie —
 * never in server memory (serverless instances do not share it). Last 10 only.
 */
export interface SendLogEntry {
  id: string;
  at: string;
  alertId: string;
  to: string;
  mode: 'Sent via Microsoft 365' | 'Simulated';
  /** Short reason, only when a configured Graph send failed. Kept small: the whole log must fit one cookie. */
  note?: string;
}

const COOKIE = 'pulse-sendlog';
export const MAX_ENTRIES = 10;

export async function readLog(): Promise<SendLogEntry[]> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return [];
  try {
    const v = JSON.parse(decodeURIComponent(raw));
    return Array.isArray(v) ? (v as SendLogEntry[]).slice(0, MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

/** Only callable from a route handler or server action. */
export async function writeLog(entries: SendLogEntry[]): Promise<void> {
  (await cookies()).set(COOKIE, encodeURIComponent(JSON.stringify(entries.slice(0, MAX_ENTRIES))), {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
  });
}
