import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { FIELDS, TBC, type Task } from '../types';
import type { TabProps } from './Workspace';
export default function BriefTab({ draft, setDraft, copy }: TabProps) {
  const [item, setItem] = useState('');
  const field = (name: string, value: string) => setDraft(d => ({ ...d, fields: { ...d.fields, [name]: value } }));
  const tasks = (fn: (t: Task[]) => Task[]) => setDraft(d => ({ ...d, tasks: fn(d.tasks) }));
  const add = () => { if (item.trim()) { tasks(t => [...t, { id: `t${Date.now()}`, text: item.trim(), done: false }]); setItem(''); } };
  const text = (md: boolean) => [
    `${md ? '# ' : ''}${draft.title || 'Untitled request'}`, '',
    ...FIELDS.map(f => `${md ? `**${f}:**` : `${f}:`} ${draft.fields[f]?.trim() || TBC}${md ? '  ' : ''}`),
    '', md ? '## Deliverables checklist' : 'Deliverables checklist:',
    ...(draft.tasks.length ? draft.tasks.map(t => `${md ? '- ' : ''}[${t.done ? 'x' : ' '}] ${t.text}`) : [TBC]),
  ].join('\n');
  return (<div className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      {FIELDS.map((f, i) => <label key={f} className={`text-xs font-semibold text-slate-600 ${i < 3 || f === 'Definition of Done' ? 'sm:col-span-2' : ''}`}>{f}
        <div data-value={draft.fields[f] ?? TBC} className={`grow-wrap boxed mt-1 rounded-lg border text-sm font-normal text-ink ${draft.fields[f] === TBC ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
          <textarea rows={1} value={draft.fields[f] ?? TBC} onChange={e => field(f, e.target.value.replace(/\n/g, ' '))} onKeyDown={e => e.key === 'Enter' && e.preventDefault()}
            onFocus={e => e.target.value === TBC && e.target.select()} onBlur={e => !e.target.value.trim() && field(f, TBC)} /></div></label>)}
    </div>
    <h3 className="pt-2 font-bold">Deliverables checklist</h3>
    {!draft.tasks.length && <p className="text-sm text-slate-600">No deliverables confirmed yet. Add one once the client agrees it.</p>}
    <ul className="space-y-1">{draft.tasks.map(t => <li key={t.id} className="flex items-center gap-3 rounded-lg bg-slate-50 p-2.5 text-sm">
      <input type="checkbox" aria-label={`Done: ${t.text}`} checked={t.done} onChange={() => tasks(all => all.map(x => x.id === t.id ? { ...x, done: !x.done } : x))} className="size-4 accent-brand" />
      <span className="flex-1">{t.text}</span>
      <button aria-label={`Delete ${t.text}`} onClick={() => tasks(all => all.filter(x => x.id !== t.id))}><Trash2 size={16} /></button></li>)}</ul>
    <div className="flex gap-2"><input aria-label="New checklist item" placeholder="Add an item" value={item} onChange={e => setItem(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} className="flex-1 rounded-lg border border-slate-200 p-2 text-sm" />
      <button className="btn flex items-center gap-1" onClick={add}><Plus size={16} aria-hidden />Add</button></div>
    <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
      <button className="btn" onClick={() => copy(text(true), 'Markdown copied')}>Copy Markdown</button>
      <button className="btn btn-dark" onClick={() => copy(text(false), 'Brief copied')}>Copy Brief</button></div>
  </div>);
}
