import { useState } from 'react';
import { TBC, type Question } from '../types';
import type { TabProps } from './Workspace';
const FIELD_FOR: Record<string, string> = { 'Deliverables / Scope': 'Deliverables', 'Deadline / Timeline': 'Deadline', Budget: 'Budget', 'Content Owner': 'Content Owner', 'Style Direction': 'Style Direction', Features: 'Features', 'Definition of Done': 'Definition of Done' };
const GROUPS = ['Blocker', 'High Priority', 'Nice to Have'] as const;
export default function QuestionsTab({ draft, setDraft, copy }: TabProps) {
  const [format, setFormat] = useState<'Email' | 'WhatsApp'>('Email');
  // Resolved means the user filled or changed the matching brief field. Derived, so clearing it brings the question back.
  const open = draft.questions.filter(q => {
    const field = FIELD_FOR[q.id];
    const value = (draft.fields[field] ?? '').trim();
    return !field || !value || value.toLowerCase() === TBC.toLowerCase() || value === draft.initial[field];
  });
  const resolved = draft.questions.length - open.length;
  const chosen = open.filter(q => q.selected && q.text.trim());
  const patch = (id: string, p: Partial<Question>) => setDraft(d => ({ ...d, questions: d.questions.map(q => q.id === id ? { ...q, ...p } : q) }));
  const list = GROUPS.flatMap(g => chosen.filter(q => q.priority === g)).map((q, i) => `${i + 1}. ${q.text.trim()}`);
  const message = !list.length ? '' : format === 'Email'
    ? `Subject: A few questions about the project\n\nHi,\n\nThanks for the details. Before I send a quote, could you confirm the following?\n\n${list.join('\n\n')}\n\nThank you,\nBest regards`
    : `Hi! Quick questions before I quote:\n${list.join('\n')}\nThanks!`;
  return (<div>
    <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Client Questions</h2>
      <div className="flex rounded-full bg-slate-100 p-1">{(['Email', 'WhatsApp'] as const).map(f => <button key={f} aria-pressed={format === f} onClick={() => setFormat(f)} className={`rounded-full px-3 py-1 text-xs font-semibold ${format === f ? 'bg-ink text-white' : ''}`}>{f}</button>)}</div></div>
    {resolved > 0 && <p className="mt-2 text-sm text-emerald-800">{resolved} resolved by your brief edits</p>}
    {GROUPS.map((g, gi) => { const list = open.filter(q => q.priority === g); return list.length > 0 && <section key={g} className="mt-4">
      <h3 className={`mb-2 text-sm font-bold ${['text-red-700', 'text-amber-800', 'text-slate-600'][gi]}`}>{g}</h3>
      {list.map(q => <div key={q.id} className="mb-2 flex items-start gap-3 rounded-xl bg-slate-50 p-3">
        <input type="checkbox" aria-label={`Include: ${q.text}`} checked={q.selected} onChange={() => patch(q.id, { selected: !q.selected })} className="mt-1 size-4 accent-brand" />
        <div className="grow-wrap min-w-0 flex-1 text-sm" data-value={q.text}><textarea aria-label={`Edit ${g} question`} rows={1} value={q.text} onChange={e => patch(q.id, { text: e.target.value })} className="bg-transparent" /></div></div>)}
    </section>; })}
    <h3 className="mt-4 mb-2 text-sm font-bold">{format} preview</h3>
    <pre aria-label="Message preview" className={`whitespace-pre-wrap break-words rounded-xl border p-3 font-sans text-sm ${format === 'WhatsApp' ? 'mr-6 rounded-tl-none border-emerald-200 bg-emerald-50 leading-snug' : 'border-slate-200 bg-white leading-relaxed'}`}>{message || 'Select at least one question.'}</pre>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3"><span className="text-xs text-slate-600">{chosen.length} of {open.length} selected</span>
      <button className="btn btn-dark" disabled={!chosen.length} onClick={() => copy(message, `${format} message copied`)}>{format === 'Email' ? 'Copy Email' : 'Copy WhatsApp Message'}</button></div>
  </div>);
}
