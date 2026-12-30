import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Link2 } from 'lucide-react';
import Logo from './Logo';
import RequestPane from './RequestPane';
import ReviewTab from './ReviewTab';
import BriefTab from './BriefTab';
import QuestionsTab from './QuestionsTab';
import type { Draft } from '../types';
export interface TabProps { draft: Draft; setDraft: Dispatch<SetStateAction<Draft>>; copy: (text: string, done: string) => void }
const TABS = [['Review', 'Review'], ['Brief & Checklist', 'Brief'], ['Client Questions', 'Questions']];
export default function Workspace({ draft, setDraft, copy, onNew, onShare, saving, link }: TabProps & { onNew: () => void; onShare: () => void; saving: boolean; link: string }) {
  const audit = draft.audit!;
  const [tab, setTab] = useState(0);
  const [side, setSide] = useState<'Request' | 'Audit'>('Audit');
  const [active, setActive] = useState('');
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  // Selecting on one side reveals and scrolls to the match on the other.
  function select(id: string, from: 'text' | 'card') {
    setActive(id);
    if (from === 'text') { setTab(0); setSide('Audit'); } else setSide('Request');
    setTimeout(() => document.getElementById(`${from === 'text' ? 'card' : 'mark'}-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  }
  const tone = audit.score >= 80 ? 'bg-emerald-100 text-emerald-800' : audit.score >= 50 ? 'bg-amber-100 text-amber-900' : 'bg-red-100 text-red-800';
  return (<div className="flex min-h-screen flex-col md:h-screen">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 sm:gap-3 sm:px-4 sm:py-3">
      <Logo compact />
      <div className="order-last flex w-full min-w-0 items-center gap-2 md:order-none md:w-auto md:flex-1">
      <input aria-label="Request title" value={draft.title} onChange={e => setDraft(d => ({ ...d, title: e.target.value }))} className="min-w-0 flex-1 rounded-lg px-2 py-1 text-sm font-medium hover:bg-slate-100" />
      {draft.fallback && <span role="status" className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">AI busy — instant rules audit</span>}
      <button className="btn flex shrink-0 items-center gap-1.5 px-2 sm:px-4" aria-label="Save & Copy Link" disabled={saving} onClick={onShare}>
        <Link2 size={16} aria-hidden /><span className="hidden sm:inline">{saving ? 'Saving…' : 'Save & Copy Link'}</span></button>
      </div>
      <span className={`rounded-full px-2 py-1.5 text-xs font-semibold sm:px-3 sm:text-sm ${tone}`}>Clarity: {audit.score}% — {audit.band}</span>
      <button className="btn px-3 sm:px-4" onClick={onNew}>New<span className="hidden sm:inline"> Request</span></button>
    </header>
    {link && <label className="flex items-center gap-2 bg-white px-3 py-2 text-xs">Saved. Copy this link:<input readOnly value={link} onFocus={e => e.target.select()} className="min-w-0 flex-1 rounded border border-slate-200 p-1" /></label>}
    <div className="m-3 grid grid-cols-2 rounded-xl bg-white p-1 md:hidden">
      {(['Request', 'Audit'] as const).map(s => <button key={s} aria-pressed={side === s} onClick={() => setSide(s)} className={`rounded-lg py-2 text-sm font-semibold ${side === s ? 'bg-ink text-white' : ''}`}>{s}</button>)}
    </div>
    <main className="flex min-h-0 flex-1 flex-col gap-4 p-3 md:flex-row md:p-5">
      <div className={`${side === 'Request' ? 'flex' : 'hidden'} min-h-0 md:flex md:w-[45%]`}><RequestPane raw={draft.raw} items={audit.items} active={active} onSelect={id => select(id, 'text')} /></div>
      <section className={`card ${side === 'Audit' ? 'flex' : 'hidden'} min-h-0 flex-col md:flex md:w-[55%]`}>
        <div role="tablist" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 sm:flex sm:self-start">
          {TABS.map(([t, short], i) => <button key={t} ref={el => { tabs.current[i] = el; }} role="tab" aria-selected={tab === i} tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)}
            onKeyDown={e => { const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? 2 : 0; if (step) { const n = (i + step) % 3; setTab(n); tabs.current[n]?.focus(); } }}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === i ? 'bg-white shadow-sm' : 'text-slate-600'}`}><span className="hidden sm:inline">{t}</span><span className="sm:hidden">{short}</span></button>)}
        </div>
        <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto p-1">
          {tab === 0 && <ReviewTab items={audit.items} active={active} onSelect={id => select(id, 'card')} />}
          {tab === 1 && <BriefTab draft={draft} setDraft={setDraft} copy={copy} />}
          {tab === 2 && <QuestionsTab draft={draft} setDraft={setDraft} copy={copy} />}
        </div>
      </section>
    </main>
  </div>);
}
