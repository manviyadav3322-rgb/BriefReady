export type Status = 'Confirmed' | 'Unclear' | 'Missing';
export type Category = 'Deliverables / Scope' | 'Features' | 'Content Owner' | 'Deadline / Timeline' | 'Budget' | 'Definition of Done' | 'Style Direction';
export interface Candidate { category: Category; status: 'Confirmed' | 'Unclear'; quote: string; hint: number; risk: string }
export interface Extractor<R = Candidate[]> { extract(raw: string): R }
export interface AuditItem { id: string; category: Category; status: Status; exactQuote: string | null; span: [number, number] | null; risk: string }
export interface Question { id: string; priority: 'Blocker' | 'High Priority' | 'Nice to Have'; text: string; selected: boolean }
export interface AuditResult { items: AuditItem[]; score: number; band: 'High Risk' | 'Needs Clarification' | 'Ready to Quote'; questions: Question[] }
export interface Task { id: string; text: string; done: boolean }
export const TBC = 'To be confirmed';
export const FIELDS = ['Project Goal', 'Deliverables', 'Features', 'Deadline', 'Budget', 'Style Direction', 'Content Owner', 'Definition of Done'] as const;
export interface Draft { raw: string; reviewed: boolean; title: string; fields: Record<string, string>; tasks: Task[]; questions: Question[]; audit: AuditResult | null; initial: Record<string, string>; fallback: boolean; source: Source; slug: string; synced: string }
export type Source = 'ai' | 'rules' | 'sample'
