-- PROPOSED schema for an independent Chemistry Academy project; not applied.
-- Personal progress only. Shared content/roles require further server-side design.
create table public.academy_progress (
 user_id uuid primary key references auth.users(id) on delete cascade,
 state jsonb not null default '{}'::jsonb check (jsonb_typeof(state)='object'),
 updated_at timestamptz not null default now()
);
alter table public.academy_progress enable row level security;
revoke all on public.academy_progress from anon, authenticated;
grant select,insert,update on public.academy_progress to authenticated;
create policy "read own progress" on public.academy_progress for select to authenticated using ((select auth.uid())=user_id);
create policy "insert own progress" on public.academy_progress for insert to authenticated with check ((select auth.uid())=user_id);
create policy "update own progress" on public.academy_progress for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
