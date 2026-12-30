import type { AuditItem, AuditResult, Candidate, Category, Extractor, Question } from '../types';
import { VAGUE_TERMS } from './vagueTerms';
import { verifyQuote } from './quoteVerifier';

const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DATE = `(?:\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH}|${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?)`;
const CORE: Category[] = ['Deliverables / Scope', 'Features', 'Content Owner', 'Deadline / Timeline', 'Budget', 'Definition of Done'];
const RULES: [Category, RegExp][] = [
  ['Deliverables / Scope', /\b(?:(?:web ?site|online store|e-commerce site|mobile app|app|dashboard|logo)(?: for (?:our|my|a|an|the) (?:new )?[\p{L}-]+)?|landing page|menu page|about page|home ?page|home screen|brochure|poster|flyer)(?![\p{L}\p{N}_])/giu],
  ['Features', /\b(?:contact form|log ?in|sign ?up|payments?|checkout|cart|search|booking form|online booking|gallery|notifications|chat ?bot|admin panel|inventory|blog)\b/gi],
  ['Content Owner', /\b(?:we|i|our team|client)(?:'ll|’ll| will| can)? (?:provide|send|supply|write|share)s? (?:you )?(?:all )?(?:the |our )?(?:content|text|copy|photos|images)\b/gi],
  ['Deadline / Timeline', new RegExp(`\\b(?:(?:by|before|on|deadline is) ${DATE}|${DATE}|(?:in|within) \\d+ (?:business |working )?(?:days?|weeks?|months?)|by (?:next )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\\b`, 'gi')],
  ['Budget', /(?:₹|\$|€|£|\brs\.?|\binr|\busd)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakh)\b)?(?:\s?(?:-|–|to)\s?(?:₹|\$|€|£)?\s?\d[\d,]*k?)?|\b\d[\d,]*\s?(?:rupees|dollars|inr)\b|(?<=\bbudget (?:is|of) )\d[\d,]*k?/gi],
  ['Definition of Done', /\b(?:done when|sign[- ]?off|approved by|acceptance criteria|success means)\b[^.!?\n]*/gi],
  ['Style Direction', /\b(?:brand guidelines|colou?r (?:palette|scheme)[^.!?\n]*|(?:blue|green|red|black|white|pastel)(?: and \w+)? (?:theme|colou?rs))\b/gi],
];
const NEGATED = /\b(?:no|not|don't|don’t|without|never)\b[^.!?,\n]{0,25}$/i;

export const vagueCandidates = (raw: string): Candidate[] => VAGUE_TERMS.flatMap(([re, category, risk]) =>
  [...raw.matchAll(re)].map(m => ({ category, status: 'Unclear' as const, quote: m[0], hint: m.index, risk })));

export const rulesExtractor: Extractor = {
  extract(raw) {
    const found: Candidate[] = [];
    for (const [category, re] of RULES) for (const m of raw.matchAll(re)) {
      const negated = NEGATED.test(raw.slice(0, m.index));
      found.push({ category, status: negated ? 'Unclear' : 'Confirmed', quote: m[0], hint: m.index,
        risk: negated ? 'Mentioned next to a negative; check whether it is wanted.' : 'Stated in the request. Check the details before quoting.' });
    }
    found.push(...vagueCandidates(raw));
    return found;
  },
};

const MISSING: Record<string, [Question['priority'], string, string]> = {
  'Deliverables / Scope': ['Blocker', 'Nothing concrete to price yet.', 'What exactly should be delivered (pages, screens or files)?'],
  'Deadline / Timeline': ['Blocker', 'No date to plan or price against.', 'What date do you need it by?'],
  'Budget': ['Blocker', 'You cannot size the work to a budget.', 'What is your budget range?'],
  'Features': ['High Priority', 'Required behaviour is unknown.', 'Which features must work on day one?'],
  'Content Owner': ['High Priority', 'Writing and photos may land on you unpaid.', 'Who will provide the text and images?'],
  'Definition of Done': ['High Priority', 'No agreed point where the work ends.', 'Who approves the work, and what counts as finished?'],
  'Style Direction': ['High Priority', '', 'Can you share two examples of the look you want?'],
};

export function buildAudit(raw: string, candidates: Candidate[]): AuditResult {
  const items: AuditItem[] = [];
  for (const c of [...candidates].sort((a, b) => a.hint - b.hint)) {
    const span = verifyQuote(raw, c.quote, c.hint);
    if (!span) continue; // unverifiable quotes are never shown or confirmed
    items.push({ id: `i${items.length}`, category: c.category, status: c.status, exactQuote: raw.slice(...span), span, risk: c.risk });
  }
  for (const category of CORE) if (!items.some(i => i.category === category))
    items.push({ id: `i${items.length}`, category, status: 'Missing', exactQuote: null, span: null, risk: MISSING[category][1] });

  const count = (s: string) => items.filter(i => i.status === s).length;
  let score = Math.round((100 * (count('Confirmed') + 0.4 * count('Unclear'))) / items.length);
  if (items.some(i => i.status === 'Missing' && MISSING[i.category][0] === 'Blocker')) score = Math.min(score, 79);
  const band = score >= 80 ? 'Ready to Quote' : score >= 50 ? 'Needs Clarification' : 'High Risk';

  const questions: Question[] = [];
  for (const category of Object.keys(MISSING) as Category[]) {
    const mine = items.filter(i => i.category === category);
    const vague = mine.filter(i => i.status === 'Unclear');
    const settled = mine.some(i => i.status === 'Confirmed') && (category === 'Deadline / Timeline' || category === 'Budget');
    if (settled || (!vague.length && !mine.some(i => i.status === 'Missing'))) continue;
    const [rank, , ask] = MISSING[category];
    const priority = rank === 'Blocker' && mine.some(i => i.status === 'Confirmed') ? 'High Priority' : rank;
    const said = [...new Set(vague.map(i => `“${i.exactQuote}”`))].join(', ');
    questions.push({ id: category, priority, selected: true, text: said ? `You wrote ${said}. ${ask}` : ask });
  }
  questions.push({ id: 'assets', priority: 'Nice to Have', selected: false, text: 'Do you have a logo, photos or brand files to share?' });
  return { items, score, band, questions };
}

export const analyzeRequest = (rawText: string): AuditResult => buildAudit(rawText, rulesExtractor.extract(rawText));
