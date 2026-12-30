export default function Logo({ compact = false }: { compact?: boolean }) {
  return <span className="flex items-center gap-2 font-bold"><span className="grid size-7 place-items-center rounded-lg bg-ink"><span className="size-2.5 rounded-full bg-brand" /></span><span className={compact ? 'sr-only sm:not-sr-only' : ''}>BriefReady</span></span>;
}
