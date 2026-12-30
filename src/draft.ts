import { TBC, FIELDS, type AuditResult, type Draft, type Source } from './types';
const KEY = 'briefready.draft.v5';
const SKIP = /^(?:our|my|the|a|an|new|modern|simple|clean|nice|professional|sleek|minimal|cheap|affordable)$/i;
/** A readable goal built only from words the client used. */
function goal(raw: string, quote: string) {
  const at = raw.indexOf(quote);
  const forWhom = quote.match(/^(.+?) for (?:our|my|a|an|the) (?:new )?(.+)$/i);
  const before = raw.slice(0, at).match(/\b(?:our|my|the|a|an)\s+([\p{L}-]+)\s+$/iu)?.[1];
  const noun = forWhom ? `${forWhom[2]} ${forWhom[1]}` : before && !SKIP.test(before) ? `${before} ${quote}` : quote;
  const redo = /\b(?:redesign|revamp)\b/i.test(raw);
  const text = redo ? `Redesign of the ${noun}` : noun;
  return text[0].toUpperCase() + text.slice(1);
}
export const empty: Draft = { raw: '', reviewed: false, title: '', fields: {}, tasks: [], questions: [], audit: null, initial: {}, fallback: false, source: 'rules', slug: '', synced: '' };
export function load(): Draft {
  try { const d = JSON.parse(localStorage.getItem(KEY) ?? ''); return typeof d.raw === 'string' && (!d.reviewed || d.audit) ? { ...empty, ...d } : empty; } catch { return empty; }
}
export function save(d: Draft) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage blocked: keep working in memory */ } }
export function makeDraft(raw: string, audit: AuditResult, source: Source): Draft {
  const { items, questions } = audit;
  const said = (...c: string[]) => [...new Set(items.filter(i => i.status === 'Confirmed' && c.includes(i.category)).map(i => i.exactQuote!))];
  const parts = said('Deliverables / Scope', 'Features');
  const first = said('Deliverables / Scope')[0];
  const summary = first ? goal(raw, first) : '';
  const values = [summary ? [summary] : [], said('Deliverables / Scope'), said('Features'), said('Deadline / Timeline'), said('Budget'), said('Style Direction'), said('Content Owner'), said('Definition of Done')];
  const fields = Object.fromEntries(FIELDS.map((f, i) => [f, values[i].join(', ') || TBC]));
  return { raw, reviewed: true, questions, audit, source, fallback: source === 'rules', slug: '', synced: '', fields, initial: fields,
    title: summary || 'Untitled request',
    tasks: parts.map((text, i) => ({ id: `t${i}`, text, done: false })) };
}
