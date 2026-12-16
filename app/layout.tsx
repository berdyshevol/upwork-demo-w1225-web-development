import type { Metadata } from 'next';
import { Suspense } from 'react';
import Nav from '@/components/Nav';
import { AS_OF, fmtDate } from '@/lib/dates';
import './globals.css';

export const metadata: Metadata = {
  title: 'PULSE Alert Engine — Rules & Routing Demo',
  description: 'Cycle-time and AR rules over the PULSE Pipeline sheet, routed to the right PM or coordinator.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-slate-800 bg-slate-900 text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-6 py-3">
            <div>
              <div className="text-lg font-bold tracking-tight">
                PULSE <span className="font-normal text-sky-300">Alert Engine</span>
              </div>
              <div className="text-xs text-slate-400">Pipeline data as of {fmtDate(AS_OF)} · seeded demo rows</div>
            </div>
            <Suspense fallback={<nav className="h-8" />}>
              <Nav />
            </Suspense>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-6 py-6">{children}</main>
        <footer className="mx-auto max-w-7xl px-6 pb-8 text-xs text-slate-500">
          Rule thresholds and routing live in the URL — share the link and the recipient sees the same alerts.
          Your test-send log is kept in a cookie in your own browser (last 10 sends) and resets when it expires.
        </footer>
      </body>
    </html>
  );
}
