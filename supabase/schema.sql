-- Run once in Supabase → SQL Editor. One private row of progress per user.
create table if not exists public.prep_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  rev        integer not null,
  data       jsonb   not null,
  updated_at timestamptz not null default now()
);

alter table public.prep_state enable row level security;

-- Signed-out visitors get nothing; a signed-in user reaches only their own row.
revoke all on public.prep_state from anon;
grant select, insert, update on public.prep_state to authenticated;

create policy "read own progress"   on public.prep_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "create own progress" on public.prep_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own progress" on public.prep_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
