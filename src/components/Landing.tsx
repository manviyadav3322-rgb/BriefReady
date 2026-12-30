import { useRef } from 'react';
import { ArrowRight, X } from 'lucide-react';
import Logo from './Logo';
import { SAMPLES, EXAMPLE } from '../data/samples';
import precached from '../data/precached.json';
const { score, band } = precached[EXAMPLE];
export default function Landing({ text, onText, onReview, onExample, busy, locked }: { busy: boolean; locked: boolean; text: string; onText: (t: string) => void; onReview: () => void; onExample: (t: string) => void }) {
  const how = useRef<HTMLDialogElement>(null);
  const chip = 'rounded-full px-3 py-1 text-xs font-semibold';
  return (<>
    <div className="grid-bg relative isolate min-h-[80vh] px-4">
      <nav className="flex items-center justify-between py-4 md:px-6"><Logo /><div className="flex items-center gap-3"><button className="text-xs text-slate-500 underline underline-offset-2 hover:text-brand" onClick={() => window.dispatchEvent(new Event('briefready:replay-intro'))}>Home</button><button className="btn" onClick={() => how.current?.showModal()}>How it works</button></div></nav>
      <main className="mx-auto max-w-2xl pt-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Paste a project request.<br />Get a verified brief.</h1>
        <p className="mt-4 text-slate-600">Separate confirmed requirements from vague wording and missing decisions.</p>
        <div className="card mt-8 text-left">
          <textarea disabled={busy} aria-label="Project request" value={text} onChange={e => onText(e.target.value)} rows={5} placeholder="Paste an email, Slack note, or WhatsApp message" className="w-full resize-y rounded-xl bg-slate-100 p-4" />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {SAMPLES.map(s => <button key={s.label} disabled={busy} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium" onClick={() => onText(s.text)}>Try: {s.label}</button>)}
            <button className="btn btn-dark ml-auto flex items-center gap-2" disabled={!text.trim() || locked} aria-busy={busy} onClick={onReview}>{busy ? 'Analyzing…' : 'Review Request'} <ArrowRight size={16} aria-hidden /></button>
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-600">AI-powered audit · Verbatim quote verification · Instant fallback if busy · No account required</p>
      </main>
    </div>
    <section aria-label="Features" className="mx-auto grid max-w-5xl gap-4 p-4 py-12 md:grid-cols-4">
      <button disabled={locked} onClick={() => onExample(EXAMPLE)} className="flex flex-col items-start justify-start rounded-2xl bg-gradient-to-br from-brand to-[#1b2e9e] p-6 text-left text-white transition hover:brightness-110 md:col-span-2 md:row-span-2">
        <h2 className="text-lg font-bold">Live Split-Screen Audit</h2>
        <p className="mt-8 w-full rounded-xl bg-white/10 p-4 text-xl font-semibold">Build a <span className="text-amber-300">modern</span> <span className="text-emerald-300">website</span> <span className="text-amber-300">quickly</span></p>
        <span className="mt-6 flex items-center gap-2 text-sm font-semibold">Try this example <ArrowRight size={16} aria-hidden /></span>
      </button>
      <div className="card"><h2 className="mb-3 font-bold">Three-Way Split</h2><div className="flex flex-wrap gap-2"><span className={`${chip} bg-emerald-100 text-emerald-800`}>Confirmed</span><span className={`${chip} bg-amber-100 text-amber-800`}>Unclear</span><span className={`${chip} bg-red-100 text-red-800`}>Missing</span></div></div>
      <div className="rounded-2xl bg-ink p-5 text-white md:row-span-2"><h2 className="font-bold">Live Clarity Score</h2><p className="my-6 text-5xl font-bold text-amber-300">{score}%</p><p className="text-sm">{band} for “{EXAMPLE}”</p></div>
      <div className="card"><h2 className="mb-3 font-bold">Vague-Term Flagger</h2><div className="flex flex-wrap gap-2">{['modern', 'simple', 'ASAP', 'quickly'].map(t => <span key={t} className={`${chip} bg-amber-100 text-amber-800`}>{t}</span>)}</div></div>
      <div className="card md:col-span-4"><h2 className="font-bold">Prioritized Client Questions</h2><p className="mt-2 text-sm text-slate-600">Blocker: What is your budget range? · High Priority: Who provides the text? · Nice to Have: Any brand files?</p></div>
    </section>
    <dialog ref={how} className="m-auto max-w-md rounded-2xl p-6 backdrop:bg-black/40">
      <div className="flex justify-between gap-8"><h2 className="text-lg font-bold">How it works</h2><button aria-label="Close" onClick={() => how.current?.close()}><X /></button></div>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
        <li>Paste the request exactly as the client wrote it.</li><li>Review what is confirmed, unclear and missing, each tied to a quote.</li>
        <li>Edit the draft brief. Anything unresolved stays “To be confirmed”.</li><li>Copy the questions and send them to your client.</li>
      </ol>
      <p className="mt-4 text-sm text-slate-600">Your own text is sent to Google Gemini, which may use free-tier data to improve its products. If AI is unavailable, rules in your browser read English phrases instead. Either can miss things, so check the result before quoting. “Save & Copy Link” stores the request and brief in our database, and anyone with the link can view and edit them.</p>
    </dialog>
  </>);
}
