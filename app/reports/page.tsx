import { AS_OF, fmtDate, fmtMoney } from '@/lib/dates';
import { arAging, BUCKETS, INTERVALS, pmCycleTimes } from '@/lib/reports';
import { rulesFromParams } from '@/lib/rules';

export const dynamic = 'force-dynamic';

const fmtDays = (n: number | null) => (n == null ? '—' : `${n}d`);

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const rules = rulesFromParams(await searchParams);
  const { rows, company } = pmCycleTimes(rules);
  const aging = arAging();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports</h1>

      <section className="card overflow-x-auto">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold">PM cycle times</h2>
          <p className="text-xs text-slate-500">
            Average days per completed interval. Red means slower than the company average. Open alerts use the current rule settings.
          </p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">PM</th>
              <th className="th text-right">Jobs</th>
              {INTERVALS.map((i) => (
                <th key={i.key} className="th text-right">{i.label}</th>
              ))}
              <th className="th text-right">Open alerts</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} data-testid="pm-row" className="border-t border-slate-100">
                <td className="td font-medium">{r.label}</td>
                <td className="td text-right tabular-nums">{r.jobs}</td>
                {r.averages.map((v, i) => {
                  const c = company.averages[i];
                  const slow = v != null && c != null && v > c;
                  return (
                    <td key={i} data-testid="avg" className={`td text-right tabular-nums ${slow ? 'font-semibold text-rose-700' : ''}`}>
                      {fmtDays(v)}
                    </td>
                  );
                })}
                <td data-testid="open-alerts" className="td text-right font-semibold tabular-nums">{r.openAlerts}</td>
              </tr>
            ))}
            <tr data-testid="company-row" className="border-t-2 border-slate-300 bg-slate-50 font-semibold">
              <td className="td">{company.label}</td>
              <td className="td text-right tabular-nums">{company.jobs}</td>
              {company.averages.map((v, i) => (
                <td key={i} data-testid="avg" className="td text-right tabular-nums">{fmtDays(v)}</td>
              ))}
              <td className="td text-right tabular-nums" title="Average open alerts per PM">{company.openAlerts} / PM</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="card overflow-x-auto">
        <div className="flex items-baseline justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <h2 className="font-semibold">AR aging by division</h2>
            <p className="text-xs text-slate-500">Invoices with no Paid Date, aged from Invoice Date to {fmtDate(AS_OF)}.</p>
          </div>
          <div className="text-right text-sm">
            <div className="text-slate-500">Total open invoices</div>
            <div data-testid="ar-open-total" data-value={aging.total.total} className="text-xl font-bold">
              {fmtMoney(aging.total.total)}
            </div>
          </div>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Division</th>
              <th className="th text-right">Invoices</th>
              {BUCKETS.map((b) => (
                <th key={b} className="th text-right">{b}</th>
              ))}
              <th className="th text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {aging.rows.map((r) => (
              <tr key={r.division} data-testid="ar-division-row" className="border-t border-slate-100">
                <td className="td font-medium">{r.division}</td>
                <td className="td text-right tabular-nums">{r.count}</td>
                {r.buckets.map((v, i) => (
                  <td key={i} data-bucket={BUCKETS[i]} data-value={v} className={`td text-right tabular-nums ${i >= 2 && v ? 'text-rose-700' : ''}`}>
                    {v ? fmtMoney(v) : '—'}
                  </td>
                ))}
                <td data-testid="ar-row-total" data-value={r.total} className="td text-right font-semibold tabular-nums">{fmtMoney(r.total)}</td>
              </tr>
            ))}
            <tr data-testid="ar-total-row" className="border-t-2 border-slate-300 bg-slate-50 font-semibold">
              <td className="td">All divisions</td>
              <td className="td text-right tabular-nums">{aging.total.count}</td>
              {aging.total.buckets.map((v, i) => (
                <td key={i} data-bucket={BUCKETS[i]} data-value={v} className="td text-right tabular-nums">{fmtMoney(v)}</td>
              ))}
              <td className="td text-right tabular-nums">{fmtMoney(aging.total.total)}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
