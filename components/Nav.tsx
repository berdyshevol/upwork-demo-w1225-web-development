'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { RULE_IDS } from '@/lib/rules';

/** Carries rule overrides (and only those) from page to page. */
export default function Nav() {
  const pathname = usePathname();
  const sp = useSearchParams();
  const keep = new URLSearchParams();
  sp.forEach((v, k) => {
    if (RULE_IDS.some((id) => k.startsWith(`${id}.`))) keep.set(k, v);
  });
  const q = keep.toString() ? `?${keep}` : '';
  const items = [
    { href: '/', label: 'Dashboard' },
    { href: '/rules', label: 'Rules' },
    { href: '/reports', label: 'Reports' },
  ];
  return (
    <nav className="flex gap-1 text-sm">
      {items.map((i) => {
        const active = i.href === '/' ? pathname === '/' : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={`${i.href}${q}`}
            className={`rounded px-3 py-1.5 ${active ? 'bg-sky-500/20 text-sky-200' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            {i.label}
          </Link>
        );
      })}
      {q && <span className="self-center rounded bg-amber-400/20 px-2 py-0.5 text-xs text-amber-200">custom rules active</span>}
    </nav>
  );
}
