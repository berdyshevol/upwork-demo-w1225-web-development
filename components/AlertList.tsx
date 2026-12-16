import Link from 'next/link';
import type { Alert } from '@/lib/types';

export default function AlertList({ alerts, query, empty }: { alerts: Alert[]; query: string; empty?: string }) {
  if (!alerts.length) return <p className="px-4 py-6 text-sm text-slate-500">{empty ?? 'No alerts.'}</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {alerts.map((a) => (
        <li key={a.id} data-testid="alert-item" className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
          <Link href={`/alerts/${a.id}${query}`} className="min-w-[13rem] font-medium text-sky-700 hover:underline">
            {a.ruleLabel}
          </Link>
          <span className="font-mono text-xs text-slate-500">{a.projectId}</span>
          <span className="flex-1 truncate">{a.job.jobName}</span>
          <span className="rounded bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
            {a.days}d / {a.thresholdDays}d
          </span>
          <span className="text-xs text-slate-500">→</span>
          <span data-testid="recipient" className="text-xs font-medium text-slate-700">
            {a.recipient.name} ({a.routeTo})
          </span>
        </li>
      ))}
    </ul>
  );
}
