create table if not exists public.briefs (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  raw_text      text not null check (char_length(raw_text) <= 20000),
  audit_json    jsonb not null,
  clarity_score smallint not null check (clarity_score between 0 and 100),
  source        text not null check (source in ('ai', 'rules', 'sample')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
-- slug lookups use the unique constraint's index
create index if not exists briefs_created_at_idx on public.briefs (created_at desc);

-- No policies on purpose: browser keys get nothing. Only the server's secret key can reach the table.
alter table public.briefs enable row level security;
revoke all on public.briefs from anon, authenticated;
grant select, insert, update on public.briefs to service_role;
