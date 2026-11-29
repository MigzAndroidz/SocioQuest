-- SocioQuest Capstone Research Schema (URDO-RF-2026-001)
-- Covers Phase 4 Leaderboard + Phase 5 RA 10173-Compliant Research Telemetry.
-- Run this migration inside your Supabase SQL Editor when ready.

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. LEADERBOARD ENTRIES (Phase 4+)
-- ============================================================================
create table if not exists public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  participant_code text,
  section_code text,
  nickname text not null check (char_length(trim(nickname)) between 1 and 40),
  mode text not null check (mode in ('daily', 'chapter', 'versus-ai', 'multiplayer')),
  chapter smallint check (chapter is null or chapter between 1 and 4),
  score integer not null check (score >= 0),
  max_score integer not null check (max_score > 0),
  accuracy_pct integer not null check (accuracy_pct between 0 and 100),
  total_time_ms bigint not null check (total_time_ms >= 0),
  date_key text,
  created_at timestamptz not null default now()
);

create index if not exists idx_leaderboard_rank
  on public.leaderboard_entries (mode, chapter, score desc, accuracy_pct desc, total_time_ms asc);

-- ============================================================================
-- 2. RESEARCH PARTICIPANTS (Phase 5 — RA 10173 Anonymous Consent)
-- Zero full names, email addresses, or student IDs are collected.
-- ============================================================================
create table if not exists public.research_participants (
  id uuid primary key default gen_random_uuid(),
  participant_code text not null unique check (char_length(trim(participant_code)) between 2 and 32),
  section_code text,
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 3. RESEARCH MOVES (Phase 5 — Per-Move Telemetry)
-- ============================================================================
create table if not exists public.research_moves (
  id uuid primary key default gen_random_uuid(),
  participant_code text not null,
  section_code text,
  session_id text not null,
  mode text not null check (mode in ('daily', 'chapter', 'versus-ai', 'multiplayer')),
  chapter smallint check (chapter is null or chapter between 1 and 4),
  card_id text not null,
  chosen_slot integer not null,
  inserted_slot integer not null,
  is_correct boolean not null,
  response_time_ms integer not null check (response_time_ms >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_research_moves_participant
  on public.research_moves (participant_code, created_at desc);

-- ============================================================================
-- 4. RESEARCH TESTS (Phase 5 — 10-Item Pre-Test & Post-Test)
-- ============================================================================
create table if not exists public.research_tests (
  id uuid primary key default gen_random_uuid(),
  participant_code text not null,
  section_code text,
  test_type text not null check (test_type in ('pre', 'post')),
  score integer not null check (score between 0 and 10),
  total_items integer not null default 10,
  answers_json jsonb not null,
  duration_sec integer not null check (duration_sec >= 0),
  created_at timestamptz not null default now(),
  unique (participant_code, test_type)
);

-- ============================================================================
-- 5. RESEARCH SURVEYS (Phase 5 — SUS + Continuance Usage Intention)
-- ============================================================================
create table if not exists public.research_surveys (
  id uuid primary key default gen_random_uuid(),
  participant_code text not null unique,
  section_code text,
  sus_score numeric(5, 2) not null check (sus_score between 0 and 100),
  cui_mean numeric(4, 2) not null check (cui_mean between 1 and 5),
  responses_json jsonb not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 6. ROW LEVEL SECURITY (Classroom Pilot Configuration)
-- Note: For pilot classroom deployments without Supabase Auth accounts, anon
-- clients can insert anonymous telemetry/leaderboard records and read public
-- leaderboard rankings. Restrict SELECT on research_* tables via Edge Function
-- or researcher role in production deployments.
-- ============================================================================
alter table public.leaderboard_entries enable row level security;
alter table public.research_participants enable row level security;
alter table public.research_moves enable row level security;
alter table public.research_tests enable row level security;
alter table public.research_surveys enable row level security;

create policy "Public read leaderboard"
  on public.leaderboard_entries for select
  using (true);

create policy "Anon insert leaderboard"
  on public.leaderboard_entries for insert
  with check (true);

create policy "Anon upsert participant"
  on public.research_participants for insert
  with check (true);

create policy "Anon read participants for researcher export"
  on public.research_participants for select
  using (true);

create policy "Anon insert research moves"
  on public.research_moves for insert
  with check (true);

create policy "Anon read moves for researcher export"
  on public.research_moves for select
  using (true);

create policy "Anon insert research tests"
  on public.research_tests for insert
  with check (true);

create policy "Anon read tests for researcher export"
  on public.research_tests for select
  using (true);

create policy "Anon insert research surveys"
  on public.research_surveys for insert
  with check (true);

create policy "Anon read surveys for researcher export"
  on public.research_surveys for select
  using (true);
