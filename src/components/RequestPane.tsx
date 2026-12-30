import { segments } from '../engine/quoteVerifier';
import type { AuditItem } from '../types';
export default function RequestPane({ raw, items, active, onSelect }: { raw: string; items: AuditItem[]; active: string; onSelect: (id: string) => void }) {
  const marked = items.flatMap(i => (i.span ? [{ id: i.id, span: i.span }] : []));
  const seen = new Set<string>();
  return (<section className="card flex w-full flex-col">
    <h2 className="mb-3 text-sm font-semibold text-slate-500">Original request (verbatim)</h2>
    <p className="flex-1 overflow-y-auto whitespace-pre-wrap text-lg leading-9">
      {segments(raw, marked).map(s => {
        if (!s.ids.length) return <span key={s.from}>{s.text}</span>;
        const mine = items.filter(i => s.ids.includes(i.id));
        const unclear = mine.some(i => i.status === 'Unclear');
        const first = s.ids.filter(id => !seen.has(id)); first.forEach(id => seen.add(id));
        // Repeated clicks cycle through flags that share this text.
        const next = s.ids[(s.ids.indexOf(active) + 1) % s.ids.length];
        return <button key={s.from} onClick={() => onSelect(next)} aria-label={`${s.text}: ${unclear ? 'Unclear' : 'Confirmed'}`}
          className={`inline rounded px-0.5 text-left ${unclear ? 'bg-amber-100 underline decoration-amber-500 decoration-wavy underline-offset-4' : 'bg-emerald-100'} ${s.ids.includes(active) ? 'ring-2 ring-brand' : ''}`}>
          {first.map(id => <span key={id} id={`mark-${id}`} />)}{s.text}</button>;
      })}
    </p>
    <ul className="mt-3 flex gap-4 border-t border-slate-100 pt-3 text-xs">
      <li><span className="mr-1 inline-block size-3 rounded bg-emerald-200" />Confirmed</li>
      <li><span className="mr-1 inline-block size-3 rounded bg-amber-200" />Unclear / Vague</li>
      <li><span className="mr-1 inline-block size-3 rounded border border-dashed border-red-500" />Missing</li>
    </ul>
  </section>);
}
