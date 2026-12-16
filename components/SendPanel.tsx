'use client';

import { useState } from 'react';
import type { SendLogEntry } from '@/lib/sendlog';

export default function SendPanel({
  alertId,
  query,
  initialLog,
  configured,
}: {
  alertId: string;
  query: string;
  initialLog: SendLogEntry[];
  configured: boolean;
}) {
  const [log, setLog] = useState(initialLog);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/alerts/send', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ alertId, query }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? `Request failed (${res.status})`);
      setLog(json.log);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Send failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card p-4">
      <h2 className="font-semibold">Send through Microsoft 365</h2>
      <p className="mt-1 text-sm text-slate-600">
        {configured
          ? 'Graph credentials are configured: the test goes out via sendMail from the server.'
          : 'No Graph credentials on this deployment, so the send is simulated — the log shows exactly what would have gone out.'}
      </p>
      <button
        type="button"
        onClick={send}
        disabled={busy}
        className="mt-3 rounded bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
      >
        {busy ? 'Sending…' : 'Send test alert'}
      </button>
      {error && <p className="mt-2 text-sm text-rose-700">{error}</p>}

      <h3 className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500">Your send log (last 10)</h3>
      {!log.length && <p className="mt-2 text-sm text-slate-500">Nothing sent yet.</p>}
      <ul className="mt-2 space-y-2">
        {log.map((e) => (
          <li key={e.id} data-testid="send-log-entry" className="rounded border border-slate-200 p-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className={`font-semibold ${e.mode === 'Simulated' ? 'text-amber-700' : 'text-emerald-700'}`}>{e.mode}</span>
              <span className="text-slate-500">{new Date(e.at).toLocaleString()}</span>
            </div>
            <div className="mt-0.5">
              <span className="font-mono">{e.alertId}</span> → {e.to}
            </div>
            <div className="mt-0.5 text-slate-500">
              {e.mode === 'Sent via Microsoft 365'
                ? 'Delivered by Graph sendMail to the test mailbox (MS_SENDER), addressed for this recipient.'
                : e.note
                  ? `${e.note} — nothing was delivered.`
                  : 'Microsoft 365 not configured on this deployment — nothing left the server.'}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
