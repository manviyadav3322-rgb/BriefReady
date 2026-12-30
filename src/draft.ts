import { TBC, FIELDS, type AuditResult, type Draft, type Source } from './types';
const KEY = 'briefready.draft.v5';
const SKIP = /^(?:our|my|the|a|an|new|modern|simple|clean|nice|professional|sleek|minimal|cheap|affordable)$/i;
const PRODUCT = /\b(website|web ?site|online store|e-commerce site|mobile app|app|dashboard|landing page|logo|brochure|poster|flyer)\b/i;
const OWNER = /^(?:\s+redesign)?\s+for\s+(?:our|my|a|an|the)\s+(?:new\s+)?([\p{L}-]+(?:\s+(?:shop|store|studio|business|brand|clinic|salon))?)/iu;
/** A readable goal built only from words the client used. It names the product, not the first deliverable ("4-5 pages"). */
function goal(raw: string, quote = '') {
  const found = PRODUCT.exec(raw);
  if (!found) return quote && quote[0].toUpperCase() + quote.slice(1);
  const noun = found[1].toLowerCase();
  const owner = raw.slice(found.index + found[0].length).match(OWNER)?.[1];
  const before = raw.slice(0, found.index).match(/\b(?:our|my|the|a|an)\s+([\p{L}-]+)\s+$/iu)?.[1];
  const redo = /\b(?:redesign|revamp)\b/i.test(raw);
  const kind = before && !SKIP.test(before) ? `${before} ${noun}` : noun;
  const text = owner ? `${owner} ${noun}${redo ? ' redesign' : ''}` : redo ? `Redesign of the ${kind}` : kind;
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
  const summary = goal(raw, first);
  const values = [summary ? [summary] : [], said('Deliverables / Scope'), said('Features'), said('Deadline / Timeline'), said('Budget'), said('Style Direction'), said('Content Owner'), said('Definition of Done')];
  const fields = Object.fromEntries(FIELDS.map((f, i) => [f, values[i].join(', ') || TBC]));
  return { raw, reviewed: true, questions, audit, source, fallback: source === 'rules', slug: '', synced: '', fields, initial: fields,
    title: summary || 'Untitled request',
    tasks: parts.map((text, i) => ({ id: `t${i}`, text, done: false })) };
}
