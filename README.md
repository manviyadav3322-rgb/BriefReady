# BriefReady

## Problem
Client requests such as "Build a modern website quickly" leave scope, deadline, budget and sign-off undecided.
Builders quote on assumptions and pay for them later. BriefReady turns a pasted request into an editable brief
that marks each item Confirmed, Unclear or Missing, quotes the client's words, and drafts the follow-up questions.

## Architecture
    Browser (React) -> /api/analyze -> Gemini (strict JSON, temperature 0) -> quote verifier
         | on 429, timeout, error or no key
         +--> in-browser rules parser + quote verifier
    Browser -> /api/briefs, /api/briefs/:slug -> Supabase Postgres
    localStorage: instant draft cache, AI result cache, and fallback when the database is unavailable

- AI-first serverless extraction (`api/analyze.ts`); a vague-word dictionary overrides AI "Confirmed" tags.
- Deterministic verifier (`src/engine/quoteVerifier.ts`): a quote must exist in the pasted text.
- Supabase persistence with shareable `?brief=<slug>` links; edits sync after one second.
- Built-in samples are precached (`scripts/precache.ts`) and use no API quota.

## Local setup
    npm install && npm run dev
Copy `.env.example` to `.env` to enable AI and cloud save. The app works without it.

## Database
Run this in the Supabase SQL Editor (also in `supabase/schema.sql`):

```sql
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
```

## Deploy to Vercel
Import the GitHub repository (Vite preset), add these under Settings > Environment Variables, then deploy.

| Variable | Required | Value |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI | Google AI Studio key |
| `SUPABASE_URL` | For cloud save | `https://<ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | For cloud save | `sb_secret_...` key (Supabase is retiring legacy `service_role` keys) |
| `GEMINI_MODEL` | Optional | Default `gemini-3.1-flash-lite` (may shut down from 7 May 2027) |

Never prefix these with `VITE_`.

## Known limitations
- The cached samples and the example card are results from the rules parser, not from Gemini.
- Text you type is sent to Google Gemini. Google may use free-tier data to improve its products. Do not paste private details.
- The fallback rules read English only and match set phrases.
- A saved link has no login: anyone who has it can view and edit the brief. The last save wins, with no live collaboration.
- The API has no rate limit of its own, so others could use up the Gemini quota or add database rows.
- There is no delete button; remove rows in the Supabase dashboard.

## Submission Integrity
Built with React, TypeScript, Vite, Tailwind CSS, Lucide icons and the Inter font; hosted on Vercel; data in Supabase;
extraction by the Google Gemini API. AI-assisted development tools were used to build this project.
