import Link from 'next/link';
import SendPanel from '@/components/SendPanel';
import { fmtDate } from '@/lib/dates';
import { renderAlertEmail } from '@/lib/email';
import { graphConfigured } from '@/lib/graph';
import { DEFAULT_RULES, findAlert, rulesFromParams, rulesQuery } from '@/lib/rules';
import { customerBy } from '@/lib/seed';
import { readLog } from '@/lib/sendlog';

export const dynamic = 'force-dynamic';

export default async function AlertPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const rules = rulesFromParams(await searchParams);
  const q = rulesQuery(rules);
  const alert = findAlert(id, rules);
  const log = await readLog();

  if (!alert) {
    return (
      <div className="space-y-4">
        <Link href={`/${q}`} className="text-sm text-sky-700 hover:underline">← Dashboard</Link>
        <div className="card p-6">
          <h1 className="text-xl font-bold">{id}</h1>
          <p className="mt-2 text-slate-600">
            This alert is not triggered under the current rule settings. Lower the threshold on{' '}
            <Link className="text-sky-700 underline" href={`/rules${q}`}>Rules</Link> or go back to the dashboard.
          </p>
        </div>
      </div>
    );
  }

  const rule = DEFAULT_RULES.find((r) => r.id === alert.ruleId)!;
  const customer = customerBy(alert.job.customerId)!;
  const email = renderAlertEmail(alert);

  return (
    <div className="space-y-6">
      <Link href={`/${q}`} className="text-sm text-sky-700 hover:underline">← Dashboard</Link>
      <section className="card p-5">
        <div className="text-xs font-semibold uppercase tracking-wide text-rose-600">{alert.ruleLabel}</div>
        <h1 className="mt-1 text-2xl font-bold">{alert.job.jobName}</h1>
        <p className="text-sm text-slate-600">
          <span className="font-mono">{alert.projectId}</span> · {alert.job.division} ·{' '}
          <Link className="text-sky-700 hover:underline" href={`/customers/${customer.id}${q}`}>{customer.name}</Link>
        </p>
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <div className="text-slate-500">Waiting</div>
            <div className="text-lg font-semibold">
              {alert.days} days <span className="text-sm font-normal text-slate-500">(threshold {alert.thresholdDays})</span>
            </div>
            <div className="text-xs text-slate-500">{rule.fromLabel} {fmtDate(alert.job[rule.from] as string)} → {rule.toLabel} not recorded</div>
          </div>
          <div>
            <div className="text-slate-500">Routed to</div>
            <div data-testid="alert-recipient" className="text-lg font-semibold">
              {alert.recipient.name} <span className="text-sm font-normal text-slate-500">({alert.routeTo}, {alert.recipient.initials})</span>
            </div>
            <div className="text-xs text-slate-500">{alert.recipient.email}</div>
          </div>
          <div>
            <div className="text-slate-500">Routing rule</div>
            <div className="font-semibold">{rule.label} → job&apos;s {alert.routeTo === 'PM' ? 'PM' : 'coordinator'}</div>
            <Link className="text-xs text-sky-700 underline" href={`/rules${q}`}>change routing</Link>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="card">
          <div className="border-b border-slate-100 px-4 py-3 text-sm">
            <div><span className="text-slate-500">To:</span> {alert.recipient.name} &lt;{alert.recipient.email}&gt;</div>
            <div><span className="text-slate-500">Subject:</span> {email.subject}</div>
          </div>
          {/* Our own template with every field escaped — not visitor or client HTML. */}
          <div data-testid="email-preview" className="p-4" dangerouslySetInnerHTML={{ __html: email.html }} />
        </section>
        <SendPanel alertId={alert.id} query={q.replace(/^\?/, '')} initialLog={log} configured={graphConfigured()} />
      </div>
    </div>
  );
}
