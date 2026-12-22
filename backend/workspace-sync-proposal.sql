-- PROPOSED: apply only to an independent Chemistry Academy project.
create table public.academy_workspace (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check (revision > 0),
 payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text) <= 16777216)
);
alter table public.academy_workspace enable row level security;
revoke all on public.academy_workspace from anon, authenticated;
grant select,insert,update on public.academy_workspace to authenticated;
create policy academy_read_own on public.academy_workspace for select to authenticated using ((select auth.uid())=user_id);
create policy academy_insert_own on public.academy_workspace for insert to authenticated with check ((select auth.uid())=user_id);
create policy academy_update_own on public.academy_workspace for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
