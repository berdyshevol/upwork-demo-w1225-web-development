import Link from 'next/link';
import { Suspense } from 'react';
import AlertList from '@/components/AlertList';
import FilterBar from '@/components/FilterBar';
import { fmtDate, fmtMoney } from '@/lib/dates';
import { evaluateAll, rulesFromParams, rulesQuery } from '@/lib/rules';
import { customerBy, JOBS, PMS, STATUSES } from '@/lib/seed';
import { DIVISIONS } from '@/lib/types';

export const dynamic = 'force-dynamic';

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Dashboard({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined)) ?? '';
  const division = one('division');
  const pm = one('pm');
  const status = one('status');

  const rules = rulesFromParams(sp);
  const q = rulesQuery(rules);
  const all = evaluateAll(rules);

  const match = (j: (typeof JOBS)[number]) =>
    (!division || j.division === division) && (!pm || j.pm === pm) && (!status || j.status === status);
  const jobs = JOBS.filter(match);
  const alerts = all.filter((a) => match(a.job));
  const filtered = Boolean(division || pm || status);

  return (
    <div className="space-y-6">
      <section className="card overflow-x-auto">
        <div className="flex items-baseline justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold">Open alerts by rule and division</h2>
          <span className="text-sm text-slate-500">
            <span data-testid="alert-total" data-value={all.length} className="text-2xl font-bold text-slate-900">
              {all.length}
            </span>{' '}
            alerts across {JOBS.length} jobs
          </span>
        </div>
        <table data-testid="alert-matrix" className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Rule</th>
              <th className="th">Threshold</th>
              <th className="th">Routes to</th>
              {DIVISIONS.map((d) => (
                <th key={d} className="th text-right">{d}</th>
              ))}
              <th className="th text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => {
              const mine = all.filter((a) => a.ruleId === r.id);
              return (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="td font-medium">{r.label}</td>
                  <td className="td text-slate-500">
                    {r.fromLabel} → {r.toLabel} &gt; {r.thresholdDays}d
                  </td>
                  <td className="td text-slate-500">{r.routeTo}</td>
                  {DIVISIONS.map((d) => {
                    const n = mine.filter((a) => a.job.division === d).length;
                    return (
                      <td key={d} className={`td text-right tabular-nums ${n ? 'font-semibold text-rose-700' : 'text-slate-300'}`}>
                        {n}
                      </td>
                    );
                  })}
                  <td data-rule-total={r.label} data-value={mine.length} className="td text-right font-bold tabular-nums">
                    {mine.length}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
          Tune thresholds and routing on <Link className="text-sky-700 underline" href={`/rules${q}`}>Rules</Link>.
        </div>
      </section>

      <section className="card p-4">
        <Suspense>
          <FilterBar divisions={DIVISIONS} pms={PMS} statuses={STATUSES} />
        </Suspense>
      </section>

      <section className="card">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold">
            Alerts {filtered && <span className="font-normal text-slate-500">— {alerts.length} of {all.length} match the filters</span>}
          </h2>
        </div>
        <AlertList alerts={alerts} query={q} empty="No alerts for these filters." />
      </section>

      <section className="card overflow-x-auto">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold">
            PULSE Pipeline <span className="font-normal text-slate-500">— {jobs.length} of {JOBS.length} rows</span>
          </h2>
        </div>
        <table className="w-full whitespace-nowrap text-sm">
          <thead className="bg-slate-50">
            <tr>
              {['Division', 'Job Name', 'Customer', 'Carrier/TPA', 'PM', 'Coord.', 'Status', "Date Rec'd", 'Inspected', 'Est. Sent', 'Estimate $', 'Contract $', 'Start', 'Complete', 'Invoice Date', 'Invoice $', 'Paid Date', 'Project ID'].map(
                (h) => (
                  <th key={h} className="th">{h}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => {
              const c = customerBy(j.customerId);
              const n = all.filter((a) => a.projectId === j.projectId).length;
              return (
                <tr key={j.projectId} data-testid="job-row" className={`border-t border-slate-100 ${n ? 'bg-rose-50/40' : ''}`}>
                  <td className="td" data-col="division">{j.division}</td>
                  <td className="td">{j.jobName}</td>
                  <td className="td">
                    <Link className="text-sky-700 hover:underline" href={`/customers/${j.customerId}${q}`}>
                      {c?.name}
                    </Link>
                  </td>
                  <td className="td text-slate-500">{j.carrier}</td>
                  <td className="td font-mono" data-col="pm">{j.pm}</td>
                  <td className="td font-mono">{j.coordinator}</td>
                  <td className="td">{j.status}</td>
                  <td className="td">{fmtDate(j.dateRec)}</td>
                  <td className="td">{fmtDate(j.inspected)}</td>
                  <td className="td">{fmtDate(j.estSent)}</td>
                  <td className="td text-right">{fmtMoney(j.estimate)}</td>
                  <td className="td text-right">{fmtMoney(j.contract)}</td>
                  <td className="td">{fmtDate(j.start)}</td>
                  <td className="td">{fmtDate(j.complete)}</td>
                  <td className="td">{fmtDate(j.invoiceDate)}</td>
                  <td className="td text-right">{fmtMoney(j.invoiceAmt)}</td>
                  <td className="td">{fmtDate(j.paidDate)}</td>
                  <td className="td font-mono text-xs">{j.projectId}</td>
                </tr>
              );
            })}
            {!jobs.length && (
              <tr>
                <td colSpan={18} className="td py-6 text-center text-slate-500">No rows match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
