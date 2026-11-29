-- SocioQuest Optional Student Accounts & Cloud Profile Sync
-- Run this migration in your Supabase SQL Editor after 001_socioquest_schema.sql.

-- ============================================================================
-- 1. USER PROFILES TABLE (Daily Streaks, Chapter Mastery & Class Section)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  email text,
  section_code text,
  daily_stats jsonb not null default '{
    "gamesPlayed": 0,
    "gamesWon": 0,
    "currentStreak": 0,
    "maxStreak": 0,
    "lastCompletedDate": null,
    "lastWonDate": null
  }'::jsonb,
  chapter_mastery jsonb not null default '{}'::jsonb,
  overall_correct integer not null default 0 check (overall_correct >= 0),
  overall_attempted integer not null default 0 check (overall_attempted >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_section_code
  on public.profiles (section_code);

-- ============================================================================
-- 2. ROW LEVEL SECURITY POLICIES FOR PROFILES
-- ============================================================================
alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically provision a starter profile when a new Supabase user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fallback_name text;
begin
  fallback_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    'Student'
  );

  insert into public.profiles (id, display_name, email, section_code)
  values (
    new.id,
    left(fallback_name, 60),
    new.email,
    nullif(trim(new.raw_user_meta_data ->> 'section_code'), '')
  )
  on conflict (id) do update
    set email = coalesce(excluded.email, public.profiles.email),
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 3. VERIFIED STUDENT BADGES ON LEADERBOARD ENTRIES
-- ============================================================================
alter table public.leaderboard_entries
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists user_email text,
  add column if not exists is_verified boolean not null default false;

create index if not exists idx_leaderboard_section
  on public.leaderboard_entries (section_code, mode, chapter, score desc, accuracy_pct desc, total_time_ms asc);
