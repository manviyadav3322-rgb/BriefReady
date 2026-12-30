import type { AuditResult, Candidate, Extractor, Source } from '../types';
import { analyzeRequest, buildAudit, vagueCandidates } from './parser';
import precached from '../data/precached.json';

export const aiExtractor: Extractor<Promise<Candidate[]>> = {
  async extract(text) {
    const res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`analyze ${res.status}`);
    const { candidates } = await res.json();
    if (!Array.isArray(candidates)) throw new Error('bad response');
    return candidates;
  },
};

// The vague-word dictionary always wins: a flagged word can never count as Confirmed.
function merge(raw: string, ai: Candidate[]) {
  const vague = vagueCandidates(raw);
  const clash = (c: Candidate) => vague.some(v => (c.status === 'Confirmed' && c.quote.toLowerCase() === v.quote.toLowerCase()) ||
    (c.status === 'Unclear' && c.category === v.category && c.hint < v.hint + v.quote.length && v.hint < c.hint + c.quote.length));
  return [...ai.filter(c => !clash(c)), ...vague];
}

const KEY = 'briefready.cache.v1';
type Entry = { raw: string; audit: AuditResult };
const hash = (s: string) => { let h = 5381; for (const c of s) h = (h * 33) ^ c.codePointAt(0)!; return `${(h >>> 0).toString(36)}-${s.length}`; };
const readCache = (): Record<string, Entry> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };

/** Expects trimmed text, so cached offsets always match. Only AI results are cached; a fallback retries next time. */
export async function analyze(raw: string): Promise<{ audit: AuditResult; source: Source }> {
  const ready = (precached as unknown as Record<string, AuditResult>)[raw];
  if (ready) return { audit: ready, source: 'sample' };
  const id = hash(raw), cache = readCache();
  if (cache[id]?.raw === raw) return { audit: cache[id].audit, source: 'ai' };
  try {
    const audit = buildAudit(raw, merge(raw, await aiExtractor.extract(raw)));
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...Object.entries(cache), [id, { raw, audit }]].slice(-30)))); } catch { /* storage full or blocked */ }
    return { audit, source: 'ai' };
  } catch {
    return { audit: analyzeRequest(raw), source: 'rules' };
  }
}
