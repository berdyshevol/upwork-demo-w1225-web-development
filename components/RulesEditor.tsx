'use client';

import { useMemo, useState } from 'react';
import AlertList from './AlertList';
import { DEFAULT_RULES, evaluateAll, rulesQuery } from '@/lib/rules';
import type { Role, Rule } from '@/lib/types';

export default function RulesEditor({ initial }: { initial: Rule[] }) {
  const [rules, setRules] = useState(initial);
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(initial.map((r) => [r.id, String(r.thresholdDays)])),
  );
  const alerts = useMemo(() => evaluateAll(rules), [rules]);
  const q = rulesQuery(rules);

  function commit(next: Rule[]) {
    setRules(next);
    // Keep any non-rule params (none today) and replace the rule ones.
    window.history.replaceState(null, '', `/rules${rulesQuery(next)}`);
  }

  function setDays(id: string, raw: string) {
    setDrafts((d) => ({ ...d, [id]: raw }));
    if (!/^\d+$/.test(raw)) return;
    const n = Number(raw);
    if (n < 1 || n > 365) return;
    commit(rules.map((r) => (r.id === id ? { ...r, thresholdDays: n } : r)));
  }

  function setRoute(id: string, routeTo: Role) {
    commit(rules.map((r) => (r.id === id ? { ...r, routeTo } : r)));
  }

  function reset() {
    setDrafts(Object.fromEntries(DEFAULT_RULES.map((r) => [r.id, String(r.thresholdDays)])));
    commit(DEFAULT_RULES);
  }

  return (
    <div className="space-y-6">
      <section className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Rule</th>
              <th className="th">Interval</th>
              <th className="th">Threshold (days)</th>
              <th className="th">Route to</th>
              <th className="th text-right">Firing</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => {
              const def = DEFAULT_RULES.find((d) => d.id === r.id)!;
              const name = `${r.fromLabel === 'Est. Sent' ? 'Estimate' : r.fromLabel === 'Inspected' ? 'Inspection' : r.fromLabel} → ${
                r.toLabel === 'Est. Sent' ? 'Estimate' : r.toLabel
              }`;
              const draft = drafts[r.id];
              const invalid = !/^\d+$/.test(draft) || Number(draft) < 1 || Number(draft) > 365;
              return (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="td font-medium">{r.label}</td>
                  <td className="td text-slate-600">{name}</td>
                  <td className="td">
                    <input
                      type="number"
                      min={1}
                      max={365}
                      aria-label={`${name} threshold (days)`}
                      value={draft}
                      onChange={(e) => setDays(r.id, e.target.value)}
                      className={`w-24 rounded border px-2 py-1 ${invalid ? 'border-rose-400' : 'border-slate-300'}`}
                    />
                    {r.thresholdDays !== def.thresholdDays && <span className="ml-2 text-xs text-slate-500">default {def.thresholdDays}</span>}
                    {invalid && <div className="text-xs text-rose-600">1–365 days; using {r.thresholdDays}</div>}
                  </td>
                  <td className="td">
                    <select
                      aria-label={`${name} routing`}
                      value={r.routeTo}
                      onChange={(e) => setRoute(r.id, e.target.value as Role)}
                      className="rounded border border-slate-300 bg-white px-2 py-1"
                    >
                      <option value="PM">PM</option>
                      <option value="Coordinator">Coordinator</option>
                    </select>
                    {r.routeTo !== def.routeTo && <span className="ml-2 text-xs text-slate-500">default {def.routeTo}</span>}
                  </td>
                  <td className="td text-right font-semibold tabular-nums">{alerts.filter((a) => a.ruleId === r.id).length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
          <span>Shareable link: <code className="break-all">/rules{q || ' (defaults)'}</code></span>
          <button type="button" onClick={reset} className="rounded px-2 py-1 text-sky-700 hover:bg-sky-50">Reset to defaults</button>
        </div>
      </section>

      <section className="card">
        <div className="flex items-baseline justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold">Alerts under these settings</h2>
          <span data-testid="rules-alert-total" data-value={alerts.length} className="text-2xl font-bold">{alerts.length}</span>
        </div>
        <AlertList alerts={alerts} query={q} empty="No job crosses a threshold under these settings." />
      </section>
    </div>
  );
}
