import Link from 'next/link';
import { notFound } from 'next/navigation';
import AlertList from '@/components/AlertList';
import { fmtDate, fmtMoney } from '@/lib/dates';
import { evaluateAll, rulesFromParams, rulesQuery } from '@/lib/rules';
import { customerBy, JOBS, staffBy } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export default async function CustomerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const customer = customerBy(id);
  if (!customer) notFound();
  const rules = rulesFromParams(await searchParams);
  const q = rulesQuery(rules);
  const jobs = JOBS.filter((j) => j.customerId === id);
  const alerts = evaluateAll(rules).filter((a) => a.job.customerId === id);
  const divisions = [...new Set(jobs.map((j) => j.division))];

  return (
    <div className="space-y-6">
      <Link href={`/${q}`} className="text-sm text-sky-700 hover:underline">← Dashboard</Link>
      <section className="card p-5">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Customer record</div>
        <h1 className="mt-1 text-2xl font-bold">{customer.name}</h1>
        <p className="text-sm text-slate-600">{customer.address}</p>
        <p className="mt-3 text-sm">
          Entered once, {jobs.length} job{jobs.length === 1 ? '' : 's'} across{' '}
          <span data-testid="customer-divisions" className="font-semibold">{divisions.join(' · ')}</span>
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {jobs.map((j) => (
          <article key={j.projectId} data-testid="customer-job" className="card p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="rounded bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">{j.division}</span>
              <span className="font-mono text-xs text-slate-500">{j.projectId}</span>
            </div>
            <h2 className="mt-2 font-semibold">{j.jobName}</h2>
            <p className="text-slate-500">{j.carrier} · {j.status}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
              <dt className="text-slate-500">PM</dt><dd>{staffBy(j.pm).name}</dd>
              <dt className="text-slate-500">Coordinator</dt><dd>{staffBy(j.coordinator).name}</dd>
              <dt className="text-slate-500">Inspected</dt><dd>{fmtDate(j.inspected)}</dd>
              <dt className="text-slate-500">Est. Sent</dt><dd>{fmtDate(j.estSent)}</dd>
              <dt className="text-slate-500">Contract $</dt><dd>{fmtMoney(j.contract)}</dd>
              <dt className="text-slate-500">Start → Complete</dt><dd>{fmtDate(j.start)} → {fmtDate(j.complete)}</dd>
              <dt className="text-slate-500">Invoice</dt><dd>{fmtMoney(j.invoiceAmt)} {j.invoiceDate ? `on ${fmtDate(j.invoiceDate)}` : ''}</dd>
              <dt className="text-slate-500">Paid</dt><dd>{fmtDate(j.paidDate)}</dd>
            </dl>
          </article>
        ))}
      </section>

      <section className="card">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold">Alerts on this customer</h2>
        <AlertList alerts={alerts} query={q} empty="No alerts on this customer under the current rules." />
      </section>
    </div>
  );
}
