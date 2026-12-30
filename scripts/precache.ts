// Regenerate after changing the rules or samples: npx tsx scripts/precache.ts
import { writeFileSync } from 'node:fs';
import { analyzeRequest } from '../src/engine/parser';
import { SAMPLES, EXAMPLE } from '../src/data/samples';
const all = [...SAMPLES.map(s => s.text), EXAMPLE].map(t => [t.trim(), analyzeRequest(t.trim())]);
writeFileSync(new URL('../src/data/precached.json', import.meta.url), JSON.stringify(Object.fromEntries(all), null, 1));
