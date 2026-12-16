import { AS_OF, daysBetween } from './dates';
import { JOBS, PMS } from './seed';
import { DIVISIONS, type Division, type Job, type Rule } from './types';
import { evaluateAll } from './rules';

export const INTERVALS: { key: string; label: string; from: keyof Job; to: keyof Job }[] = [
  { key: 'recInsp', label: 'Rec’d → Inspected', from: 'dateRec', to: 'inspected' },
  { key: 'inspEst', label: 'Inspected → Estimate', from: 'inspected', to: 'estSent' },
  { key: 'estContract', label: 'Estimate → Contract', from: 'estSent', to: 'contractDate' },
  { key: 'contractStart', label: 'Contract → Start', from: 'contractDate', to: 'start' },
  { key: 'duration', label: 'Start → Complete', from: 'start', to: 'complete' },
];

function avg(jobs: Job[], from: keyof Job, to: keyof Job): number | null {
  const vals = jobs
    .filter((j) => j[from] && j[to])
    .map((j) => daysBetween(j[from] as string, j[to] as string));
  if (!vals.length) return null;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}

export interface CycleRow {
  key: string;
  label: string;
  averages: (number | null)[];
  openAlerts: number;
  jobs: number;
}

export function pmCycleTimes(rules: Rule[]): { rows: CycleRow[]; company: CycleRow } {
  const alerts = evaluateAll(rules);
  const rows = PMS.map((pm) => {
    const jobs = JOBS.filter((j) => j.pm === pm.initials);
    return {
      key: pm.initials,
      label: `${pm.name} (${pm.initials})`,
      averages: INTERVALS.map((i) => avg(jobs, i.from, i.to)),
      openAlerts: alerts.filter((a) => a.job.pm === pm.initials).length,
      jobs: jobs.length,
    };
  });
  const company = {
    key: 'company',
    label: 'Company average',
    averages: INTERVALS.map((i) => avg(JOBS, i.from, i.to)),
    openAlerts: Math.round((alerts.length / PMS.length) * 10) / 10,
    jobs: JOBS.length,
  };
  return { rows, company };
}

export const BUCKETS = ['Current', '31–60', '61–90', '90+'] as const;

export function bucketOf(age: number): number {
  if (age <= 30) return 0;
  if (age <= 60) return 1;
  if (age <= 90) return 2;
  return 3;
}

export interface AgingRow {
  division: Division | 'Total';
  buckets: number[];
  total: number;
  count: number;
}

export function arAging(asOf = AS_OF): { rows: AgingRow[]; total: AgingRow } {
  const open = JOBS.filter((j) => j.invoiceDate && !j.paidDate && j.invoiceAmt);
  const rows = DIVISIONS.map((division) => {
    const buckets = [0, 0, 0, 0];
    const mine = open.filter((j) => j.division === division);
    for (const j of mine) buckets[bucketOf(daysBetween(j.invoiceDate!, asOf))] += j.invoiceAmt!;
    return { division, buckets, total: buckets.reduce((a, b) => a + b, 0), count: mine.length };
  });
  const buckets = [0, 1, 2, 3].map((i) => rows.reduce((a, r) => a + r.buckets[i], 0));
  return {
    rows,
    total: {
      division: 'Total',
      buckets,
      total: open.reduce((a, j) => a + j.invoiceAmt!, 0),
      count: open.length,
    },
  };
}
