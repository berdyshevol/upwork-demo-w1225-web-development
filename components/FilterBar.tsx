'use client';

import { useRouter, useSearchParams } from 'next/navigation';

interface Props {
  divisions: string[];
  pms: { initials: string; name: string }[];
  statuses: readonly string[];
}

export default function FilterBar({ divisions, pms, statuses }: Props) {
  const router = useRouter();
  const sp = useSearchParams();

  function set(key: string, value: string) {
    const q = new URLSearchParams(sp.toString());
    if (value) q.set(key, value);
    else q.delete(key);
    const s = q.toString();
    router.push(s ? `/?${s}` : '/', { scroll: false });
  }

  const sel = 'mt-1 block w-48 rounded border border-slate-300 bg-white px-2 py-1.5 text-sm';
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div>
        <label htmlFor="f-division" className="text-xs font-semibold text-slate-600">Division</label>
        <select id="f-division" className={sel} value={sp.get('division') ?? ''} onChange={(e) => set('division', e.target.value)}>
          <option value="">All divisions</option>
          {divisions.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="f-pm" className="text-xs font-semibold text-slate-600">PM</label>
        <select id="f-pm" className={sel} value={sp.get('pm') ?? ''} onChange={(e) => set('pm', e.target.value)}>
          <option value="">All PMs</option>
          {pms.map((p) => (
            <option key={p.initials} value={p.initials}>{p.initials} — {p.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="f-status" className="text-xs font-semibold text-slate-600">Status</label>
        <select id="f-status" className={sel} value={sp.get('status') ?? ''} onChange={(e) => set('status', e.target.value)}>
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {(sp.get('division') || sp.get('pm') || sp.get('status')) && (
        <button
          type="button"
          className="rounded px-3 py-1.5 text-sm text-sky-700 hover:bg-sky-50"
          onClick={() => {
            const q = new URLSearchParams(sp.toString());
            ['division', 'pm', 'status'].forEach((k) => q.delete(k));
            const s = q.toString();
            router.push(s ? `/?${s}` : '/', { scroll: false });
          }}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
