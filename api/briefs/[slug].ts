import { briefs, reply, validDoc, validScore } from '../_db.js';

const slugOf = (request: Request) => {
  const slug = new URL(request.url, 'http://localhost').pathname.split('/').pop() ?? '';
  return /^[a-f0-9]{32}$/.test(slug) ? slug : null;
};

async function run(request: Request, query: (slug: string) => string, init?: RequestInit) {
  const slug = slugOf(request);
  if (!slug) return reply(404, { error: 'not_found' });
  try {
    const res = await briefs(query(slug), init);
    if (!res) return reply(503, { error: 'no_db' });
    if (!res.ok) { console.error('Supabase', res.status, await res.text()); return reply(502, { error: 'db' }); }
    const [row] = await res.json();
    return row ? reply(200, row) : reply(404, { error: 'not_found' });
  } catch (e) { console.error(e); return reply(502, { error: 'db' }); }
}

export function GET(request: Request) {
  return run(request, s => `?slug=eq.${s}&select=slug,raw_text,audit_json,source`);
}

export async function PATCH(request: Request) {
  const b = await request.json().catch(() => null);
  if (!validDoc(b?.audit_json) || !validScore(b.clarity_score)) return reply(400, { error: 'bad_input' });
  return run(request, s => `?slug=eq.${s}&select=slug`, { method: 'PATCH',
    body: JSON.stringify({ audit_json: b.audit_json, clarity_score: b.clarity_score, updated_at: new Date().toISOString() }) });
}
