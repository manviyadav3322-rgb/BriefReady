import { useState } from 'react';
import type { AuditItem } from '../types';
const BADGE = { Confirmed: 'bg-emerald-100 text-emerald-800', Unclear: 'bg-amber-100 text-amber-900', Missing: 'bg-red-100 text-red-800' };
export default function ReviewTab({ items, active, onSelect }: { items: AuditItem[]; active: string; onSelect: (id: string) => void }) {
  const [filter, setFilter] = useState('All');
  return (<>
    <div className="mb-3 flex flex-wrap gap-2">
      {['All', 'Confirmed', 'Unclear', 'Missing'].map(f => <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}
        className={`rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold ${filter === f ? 'bg-ink text-white' : ''}`}>{f} {items.filter(i => f === 'All' || i.status === f).length}</button>)}
    </div>
    <ul className="space-y-3">
      {items.filter(i => filter === 'All' || i.status === filter).map(i => <li key={i.id} id={`card-${i.id}`}>
        <button disabled={!i.span} onClick={() => onSelect(i.id)} className={`flex w-full gap-4 rounded-xl bg-slate-50 p-4 text-left disabled:cursor-default ${active === i.id ? 'ring-2 ring-brand' : ''}`}>
          <span className={`h-fit w-24 shrink-0 rounded-full py-1 text-center text-xs font-semibold ${BADGE[i.status]}`}>{i.status}</span>
          <span className="min-w-0"><span className="block text-xs font-medium text-slate-500">{i.category}</span>
            <span className="block break-words font-semibold">{i.exactQuote ? `“${i.exactQuote}”` : 'Not mentioned'}</span>
            <span className="block text-sm text-slate-600">{i.risk}</span></span>
        </button></li>)}
    </ul>
  </>);
}
