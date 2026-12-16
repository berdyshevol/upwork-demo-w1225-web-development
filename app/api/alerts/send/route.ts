import { NextResponse } from 'next/server';
import { renderAlertEmail } from '@/lib/email';
import { graphConfigured, sendViaGraph } from '@/lib/graph';
import { findAlert, rulesFromParams } from '@/lib/rules';
import { readLog, writeLog, type SendLogEntry } from '@/lib/sendlog';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: { alertId?: unknown; query?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Expected a JSON body' }, { status: 400 });
  }
  const alertId = typeof body.alertId === 'string' ? body.alertId : '';
  const query = typeof body.query === 'string' ? body.query : '';

  // The server recomputes the alert from seed + rules; it never mails client-supplied HTML.
  const alert = findAlert(alertId, rulesFromParams(new URLSearchParams(query)));
  if (!alert) return NextResponse.json({ error: 'Alert is not triggered under these rule settings' }, { status: 404 });

  const { subject, html } = renderAlertEmail(alert);
  const to = alert.recipient.email;
  let mode: SendLogEntry['mode'] = 'Simulated';
  let note: string | undefined;

  if (graphConfigured()) {
    try {
      await sendViaGraph(subject, html, to);
      mode = 'Sent via Microsoft 365';
    } catch (e) {
      note = `Graph failed: ${e instanceof Error ? e.message : 'unknown error'}`.slice(0, 60);
    }
  }

  const entry: SendLogEntry = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
    alertId,
    to,
    mode,
    ...(note ? { note } : {}),
  };
  const log = [entry, ...(await readLog())].slice(0, 10);
  await writeLog(log);
  return NextResponse.json({ entry, log });
}
