import RulesEditor from '@/components/RulesEditor';
import { rulesFromParams } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export default async function RulesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const rules = rulesFromParams(await searchParams);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Rules &amp; routing</h1>
        <p className="text-sm text-slate-600">
          Each rule watches one interval in the PULSE Pipeline and fires when it stays open past the threshold. Changes are saved in the
          URL, so the link you share carries your settings — alerts recompute as you type.
        </p>
      </div>
      <RulesEditor initial={rules} />
    </div>
  );
}
