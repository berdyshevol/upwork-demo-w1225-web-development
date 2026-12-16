/**
 * PULSE rules engine — pure, deterministic, no AI.
 *
 * evaluate → route → (email.ts renders) → (api/alerts/send delivers).
 * Every function here is a plain function of (jobs, rules, asOf), so the same
 * URL always yields the same alert set on any server instance.
 */
import { AS_OF, daysBetween } from './dates';
import { JOBS, staffBy } from './seed';
import type { Alert, Job, Role, Rule, RuleId } from './types';

export const DEFAULT_RULES: Rule[] = [
  { id: 'inspEst', label: 'Estimate overdue', from: 'inspected', to: 'estSent', fromLabel: 'Inspected', toLabel: 'Est. Sent', thresholdDays: 5, routeTo: 'Coordinator' },
  { id: 'estContract', label: 'Contract overdue', from: 'estSent', to: 'contractDate', fromLabel: 'Est. Sent', toLabel: 'Contract', thresholdDays: 14, routeTo: 'PM' },
  { id: 'contractStart', label: 'Start overdue', from: 'contractDate', to: 'start', fromLabel: 'Contract', toLabel: 'Start', thresholdDays: 10, routeTo: 'PM' },
  { id: 'duration', label: 'Construction over duration', from: 'start', to: 'complete', fromLabel: 'Start', toLabel: 'Complete', thresholdDays: 45, routeTo: 'PM' },
  { id: 'arUnpaid', label: 'Invoice unpaid', from: 'invoiceDate', to: 'paidDate', fromLabel: 'Invoice Date', toLabel: 'Paid Date', thresholdDays: 45, routeTo: 'Coordinator' },
];

export const RULE_IDS = DEFAULT_RULES.map((r) => r.id);

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function get(p: Params, key: string): string | undefined {
  if (p instanceof URLSearchParams) return p.get(key) ?? undefined;
  const v = p[key];
  return Array.isArray(v) ? v[0] : v;
}

const MAX_DAYS = 365;

/** Visitor overrides live in the query string only: `estContract.days=7&estContract.route=coordinator`. */
export function rulesFromParams(p: Params): Rule[] {
  return DEFAULT_RULES.map((rule) => {
    const out = { ...rule };
    const days = get(p, `${rule.id}.days`);
    if (days != null && /^\d+$/.test(days)) {
      const n = Number(days);
      if (n >= 1 && n <= MAX_DAYS) out.thresholdDays = n;
    }
    const route = get(p, `${rule.id}.route`)?.toLowerCase();
    if (route === 'pm') out.routeTo = 'PM';
    if (route === 'coordinator') out.routeTo = 'Coordinator';
    return out;
  });
}

/** Only non-default values are written, so the default state has a clean URL. */
export function rulesToParams(rules: Rule[]): URLSearchParams {
  const q = new URLSearchParams();
  for (const r of rules) {
    const d = DEFAULT_RULES.find((x) => x.id === r.id)!;
    if (r.thresholdDays !== d.thresholdDays) q.set(`${r.id}.days`, String(r.thresholdDays));
    if (r.routeTo !== d.routeTo) q.set(`${r.id}.route`, r.routeTo.toLowerCase());
  }
  return q;
}

export function rulesQuery(rules: Rule[]): string {
  const s = rulesToParams(rules).toString();
  return s ? `?${s}` : '';
}

/** Days the open interval has been waiting, or null if the rule does not apply to this job. */
export function openDays(job: Job, rule: Rule, asOf = AS_OF): number | null {
  const from = job[rule.from] as string | null;
  const to = job[rule.to] as string | null;
  if (!from || to) return null;
  return daysBetween(from, asOf);
}

export function routeRecipient(job: Job, routeTo: Role) {
  return staffBy(routeTo === 'PM' ? job.pm : job.coordinator);
}

export function alertId(ruleId: RuleId, projectId: string): string {
  return `${ruleId}--${projectId}`;
}

export function evaluateJob(job: Job, rules: Rule[], asOf = AS_OF): Alert[] {
  const out: Alert[] = [];
  for (const rule of rules) {
    const days = openDays(job, rule, asOf);
    if (days == null || days <= rule.thresholdDays) continue;
    out.push({
      id: alertId(rule.id, job.projectId),
      ruleId: rule.id,
      ruleLabel: rule.label,
      projectId: job.projectId,
      job,
      days,
      thresholdDays: rule.thresholdDays,
      routeTo: rule.routeTo,
      recipient: routeRecipient(job, rule.routeTo),
    });
  }
  return out;
}

export function evaluateAll(rules: Rule[], jobs: Job[] = JOBS, asOf = AS_OF): Alert[] {
  return jobs.flatMap((j) => evaluateJob(j, rules, asOf)).sort((a, b) => b.days - a.days);
}

export function findAlert(id: string, rules: Rule[]): Alert | undefined {
  return evaluateAll(rules).find((a) => a.id === id);
}
