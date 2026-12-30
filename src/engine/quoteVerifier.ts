/** Normalises case, whitespace and curly quotes, keeping a map back to original offsets. */
function normalise(s: string) {
  let out = ''; const map: number[] = [];
  for (let i = 0; i < s.length; i++) {
    let c = s[i].replace(/[‘’]/, "'").replace(/[“”]/, '"');
    if (/\s/.test(c)) { if (out.endsWith(' ')) continue; c = ' '; }
    out += c.toLowerCase()[0]; map.push(i);
  }
  return { out, map };
}
/** Returns [start, end) in the original text, using the occurrence nearest to hint, or null. */
export function verifyQuote(raw: string, quote: string, hint = 0): [number, number] | null {
  const hay = normalise(raw), needle = normalise(quote.trim()).out;
  if (!needle) return null;
  let best: [number, number] | null = null;
  for (let at = hay.out.indexOf(needle); at >= 0; at = hay.out.indexOf(needle, at + 1)) {
    const span: [number, number] = [hay.map[at], hay.map[at + needle.length - 1] + 1];
    if (!best || Math.abs(span[0] - hint) < Math.abs(best[0] - hint)) best = span;
  }
  return best;
}
/** Splits text at every span boundary so overlapping flags never nest or break. */
export function segments(raw: string, spans: { id: string; span: [number, number] }[]) {
  const cuts = [...new Set([0, raw.length, ...spans.flatMap(s => s.span)])].sort((a, b) => a - b);
  return cuts.slice(0, -1).map((from, i) => {
    const to = cuts[i + 1];
    return { from, text: raw.slice(from, to), ids: spans.filter(s => s.span[0] <= from && s.span[1] >= to).map(s => s.id) };
  });
}
