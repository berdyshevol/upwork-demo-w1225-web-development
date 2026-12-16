# PULSE Alert Engine — Rules & Routing Demo

## Live demo

https://upwork-demo-w1225-web-development.vercel.app


A working preview of Stages 1 and 2 of the PULSE build: job rows shaped exactly like the
**PULSE Pipeline** sheet go through a deterministic rules engine, every triggered alert is routed
to a named PM or coordinator, and a test alert can be sent through **Microsoft 365 (Graph
`sendMail`)** from a server route.

## What it demonstrates

- **Pipeline rows** (`lib/seed.ts`) — 25 jobs across Mitigation, Reconstruction, Roofing and
  Remodel, with the sheet's columns (Division, Job Name, Carrier/TPA, PM, Status 1–9, Date Rec'd,
  Inspected, Est. Sent, Estimate $, Contract $, Start, Complete, Project ID) plus the added
  Coordinator, Invoice Date, Invoice $ and Paid Date. Dates are frozen to an "as of" date so the
  alert set is reproducible.
- **One customer, many divisions** — e.g. *Garcia Residence* holds a Mitigation and a
  Reconstruction job on one record (`/customers/c-garcia`).
- **Rules engine** (`lib/rules.ts`) — pure TypeScript, no AI: Inspection→Estimate,
  Estimate→Contract, Contract→Start, Construction Duration, and Invoice unpaid past N days.
- **Routing** — each rule routes to the job's PM or its coordinator.
- **URL-persisted tuning** (`/rules`) — thresholds and routing live in the query string
  (`?estContract.days=7&estContract.route=coordinator`); alerts recompute as you type and the link
  reproduces the same alert set for anyone who opens it.
- **Email + send** (`/alerts/[id]`, `POST /api/alerts/send`) — HTML preview of the alert email
  and a "Send test alert" button. The server recomputes the alert, then calls Graph with the
  client-credentials flow if configured, otherwise logs a simulated send.
- **Reports** (`/reports`) — per-PM averages for the five cycle-time intervals against the
  company average, open alerts per PM, and AR aging (Current / 31–60 / 61–90 / 90+) by division.

Nothing the visitor does is held in server memory: rule edits are in the URL and the send log
(last 10) is in an httpOnly cookie in the visitor's own browser.

## Run locally

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm build          # production build
pnpm exec playwright install chromium
pnpm test           # Playwright acceptance tests (PORT=3101 pnpm test to use another port)
```

### Optional: real Microsoft 365 sends

Set these on the server (never in client code). Without them every send is "Simulated".

| Variable | Meaning |
|---|---|
| `MS_TENANT_ID` | Entra tenant ID |
| `MS_CLIENT_ID` | App registration (client) ID with the `Mail.Send` application permission |
| `MS_CLIENT_SECRET` | Client secret for that app |
| `MS_SENDER` | Mailbox the alert is sent from |

Staff emails in the seed are placeholders, so a configured test send is delivered to the
`MS_SENDER` mailbox, with the intended recipient named in the subject.

## Out of scope

Live Excel read (the Graph workbook call is sketched in `lib/seed.ts`), QuickBooks sync (Stage 3),
auth, scheduled delivery and editing job rows.
