import type { Draft } from './types';

/** Everything saved in audit_json. */
export const payload = ({ audit, title, fields, initial, tasks, questions, source }: Draft) =>
  JSON.stringify({ audit, title, fields, initial, tasks, questions, source });

export class CloudError extends Error { constructor(public status: number) { super(`cloud ${status}`); } }
async function call(path: string, init?: RequestInit) {
  const res = await fetch(`/api/briefs${path}`, { ...init, headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new CloudError(res.status);
  return res.json();
}
const content = (d: Draft) => ({ audit_json: JSON.parse(payload(d)), clarity_score: d.audit!.score });

export async function createBrief(d: Draft): Promise<string> {
  const { slug } = await call('', { method: 'POST', body: JSON.stringify({ raw_text: d.raw, source: d.source, ...content(d) }) });
  return slug;
}
export async function updateBrief(d: Draft) { await call(`/${d.slug}`, { method: 'PATCH', body: JSON.stringify(content(d)) }); }

export async function fetchBrief(slug: string): Promise<Draft> {
  const row = await call(`/${encodeURIComponent(slug)}`);
  const doc = row.audit_json, raw: string = row.raw_text;
  // Anyone with a link can edit it, so check the shape before rendering.
  const ok = typeof raw === 'string' && typeof doc?.title === 'string' && doc.fields && doc.initial
    && Array.isArray(doc.tasks) && Array.isArray(doc.questions) && Array.isArray(doc.audit?.items)
    && Object.values(doc.fields).every(v => typeof v === 'string')
    && doc.audit.items.every((i: any) => i && (i.span === null || (i.span[0] >= 0 && i.span[0] < i.span[1] && i.span[1] <= raw.length)));
  if (!ok) throw new CloudError(422);
  const draft: Draft = { ...doc, raw, slug, reviewed: true, fallback: doc.source === 'rules', synced: '' };
  return { ...draft, synced: payload(draft) };
}
