import type { Category } from '../types';
type Term = [RegExp, Category, string];
const word = (p: string) => new RegExp(`(?<![\\w-])(?:${p})(?![\\w-])`, 'gi');
const look = 'No style reference given; you may design the wrong look.';
const time = 'No date given; “soon” means something different to everyone.';
const money = 'No amount given; price expectations may not match.';
const scope = 'Sounds small but has no boundary; extra work can creep in.';
export const VAGUE_TERMS: Term[] = [
  ...['modern', 'clean', 'nice', 'professional', 'sleek', 'minimal'].map((t): Term => [word(t), 'Style Direction', look]),
  [/\b[Ll]ike\s+(?!I\b)[A-Z][\w.-]*\w/g, 'Style Direction', 'A reference was named, but not which parts to copy.'],
  ...['asap', 'quickly', 'fast', 'soon'].map((t): Term => [word(t), 'Deadline / Timeline', time]),
  ...['affordable', 'budget-friendly', 'cheap'].map((t): Term => [word(t), 'Budget', money]),
  [word('user-friendly'), 'Definition of Done', 'No test for “easy to use”; sign-off can drag on.'],
  ...['simple', 'just a quick', 'small tweak', 'nothing crazy', 'and more'].map((t): Term => [word(t), 'Deliverables / Scope', scope]),
  [/\betc\./gi, 'Deliverables / Scope', 'The list is open-ended.'],
];
