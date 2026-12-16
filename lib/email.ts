import { fmtDate, fmtMoney } from './dates';
import { customerBy, staffBy } from './seed';
import { DEFAULT_RULES } from './rules';
import type { Alert } from './types';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderAlertEmail(a: Alert): { subject: string; html: string } {
  const rule = DEFAULT_RULES.find((r) => r.id === a.ruleId)!;
  const j = a.job;
  const customer = customerBy(j.customerId);
  const subject = `[PULSE] ${a.ruleLabel}: ${j.projectId} ${j.jobName} (${a.days} days)`;
  const fromDate = j[rule.from] as string | null;
  const rows: [string, string][] = [
    ['Routed to', `${a.recipient.name} (${a.routeTo})`],
    ['Project ID', j.projectId],
    ['Customer', customer?.name ?? j.customerId],
    ['Division', j.division],
    ['Carrier / TPA', j.carrier],
    ['PM', `${staffBy(j.pm).name} (${j.pm})`],
    ['Coordinator', `${staffBy(j.coordinator).name} (${j.coordinator})`],
    ['Status', j.status],
    [rule.fromLabel, fmtDate(fromDate)],
    [rule.toLabel, 'not yet recorded'],
    ['Estimate $', fmtMoney(j.estimate)],
    ['Contract $', fmtMoney(j.contract)],
  ];
  if (a.ruleId === 'arUnpaid') rows.push(['Invoice $', fmtMoney(j.invoiceAmt)]);

  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;color:#1e293b;max-width:560px">
  <div style="background:#0f172a;color:#fff;padding:12px 16px;font-weight:600">PULSE Alert · ${esc(a.ruleLabel)}</div>
  <div style="padding:16px;border:1px solid #e2e8f0;border-top:0">
    <p style="margin:0 0 12px">Hi ${esc(a.recipient.name.split(' ')[0])},</p>
    <p style="margin:0 0 12px"><strong>${esc(j.jobName)}</strong> has been waiting <strong>${a.days} days</strong>
      from ${esc(rule.fromLabel)} to ${esc(rule.toLabel)} — the threshold is ${a.thresholdDays} days.
      You are receiving this as the job's ${esc(a.routeTo === 'PM' ? 'project manager' : 'coordinator')}.</p>
    <table style="border-collapse:collapse;width:100%;font-size:13px">
      ${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:4px 8px;border-bottom:1px solid #f1f5f9;color:#64748b;width:40%">${esc(k)}</td><td style="padding:4px 8px;border-bottom:1px solid #f1f5f9">${esc(v)}</td></tr>`,
        )
        .join('\n      ')}
    </table>
    <p style="margin:12px 0 0;font-size:12px;color:#64748b">Update the PULSE Pipeline sheet once the ${esc(rule.toLabel)} date is in, and this alert clears on the next run.</p>
  </div>
</div>`;
  return { subject, html };
}
