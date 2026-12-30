import { briefs, reply, validDoc, validScore } from '../_db.js';

export async function POST(request: Request): Promise<Response> {
  const b = await request.json().catch(() => null);
  if (typeof b?.raw_text !== 'string' || !b.raw_text || b.raw_text.length > 20_000 || !validDoc(b.audit_json)
    || !validScore(b.clarity_score) || !['ai', 'rules', 'sample'].includes(b.source)) return reply(400, { error: 'bad_input' });
  // The slug is the only access control, so it is long, random and generated on the server.
  const slug = crypto.randomUUID().replace(/-/g, '');
  try {
    const res = await briefs('?select=id,slug', { method: 'POST', body: JSON.stringify({ slug, raw_text: b.raw_text, audit_json: b.audit_json, clarity_score: b.clarity_score, source: b.source }) });
    if (!res) return reply(503, { error: 'no_db' });
    if (!res.ok) { console.error('Supabase insert', res.status, await res.text()); return reply(502, { error: 'db' }); }
    const [row] = await res.json();
    return reply(201, { id: row.id, slug: row.slug });
  } catch (e) { console.error(e); return reply(502, { error: 'db' }); }
}
