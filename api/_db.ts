// Files starting with "_" are not exposed as routes on Vercel.
export const reply = (status: number, body: unknown) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Calls the briefs table through Supabase's REST API. Returns null when the database isn't configured. */
export async function briefs(query: string, init: RequestInit = {}): Promise<Response | null> {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  // New sb_secret_ keys go in `apikey` only; legacy JWT service_role keys also need Authorization.
  const auth: Record<string, string> = key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {};
  return fetch(`${url.replace(/\/$/, '')}/rest/v1/briefs${query}`, {
    ...init, signal: AbortSignal.timeout(5000),
    headers: { apikey: key, ...auth, 'Content-Type': 'application/json', Prefer: 'return=representation' },
  });
}

export function validDoc(doc: any): boolean {
  return !!doc && Array.isArray(doc.audit?.items) && Array.isArray(doc.tasks) && Array.isArray(doc.questions)
    && typeof doc.title === 'string' && typeof doc.fields === 'object' && JSON.stringify(doc).length <= 100_000;
}
export const validScore = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 100;
