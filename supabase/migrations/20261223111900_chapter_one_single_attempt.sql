create table academy_private.chapter_one_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  run_id uuid not null default gen_random_uuid(),
  deadline timestamptz not null,
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  submitted_at timestamptz,
  legacy boolean not null default false
);
alter table academy_private.chapter_one_attempts enable row level security;
revoke all on academy_private.chapter_one_attempts from public, anon, authenticated;

-- Preserve completed attempts from the already-synced V4.6 workspace.
insert into academy_private.chapter_one_attempts(user_id, deadline, submitted_at, legacy)
select user_id, now(), now(), true
from public.academy_student_data
where item_key = 'workspace:v46'
  and jsonb_path_exists(payload, '$.snapshot.workspace.exams[*] ? (@.kind == "chapter-one-mock")');

create function academy_private.chapter_one_attempt(
  p_action text, p_question integer, p_option integer
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  student uuid := auth.uid();
  attempt academy_private.chapter_one_attempts%rowtype;
  checked_at timestamptz;
begin
  if student is null or not exists (
    select 1 from public.academy_members where user_id = student and active
  ) then
    raise exception 'Active membership required' using errcode = '42501';
  end if;

  if p_action is null or p_action not in ('status', 'start', 'answer', 'submit') then
    raise exception 'Unknown exam action' using errcode = '22023';
  end if;
  if p_action = 'answer' and (
    p_question is null or p_option is null or p_question not between 0 and 19 or p_option not between 0 and 3
  ) then
    raise exception 'Invalid question or option' using errcode = '22023';
  end if;

  if p_action = 'start' then
    -- Also recognize results synchronized by an older client after migration.
    insert into academy_private.chapter_one_attempts(user_id, deadline, submitted_at, legacy)
    select student, clock_timestamp(), clock_timestamp(), true
    where exists (
      select 1 from public.academy_student_data
      where user_id = student and item_key = 'workspace:v46'
        and jsonb_path_exists(payload, '$.snapshot.workspace.exams[*] ? (@.kind == "chapter-one-mock")')
    )
    on conflict (user_id) do nothing;

    insert into academy_private.chapter_one_attempts(user_id, deadline)
    values (student, clock_timestamp() + interval '40 minutes')
    on conflict (user_id) do nothing;
  end if;

  select * into attempt from academy_private.chapter_one_attempts where user_id = student for update;
  if not found then return null; end if;

  checked_at := clock_timestamp();
  if attempt.submitted_at is null then
    if checked_at >= attempt.deadline or p_action = 'submit' then
      update academy_private.chapter_one_attempts
      set submitted_at = least(checked_at, attempt.deadline) where user_id = student returning * into attempt;
    elsif p_action = 'answer' then
      update academy_private.chapter_one_attempts
      set answers = jsonb_set(answers, array[p_question::text], to_jsonb(p_option))
      where user_id = student returning * into attempt;
    end if;
  end if;

  return jsonb_build_object(
    'run_id', attempt.run_id,
    'remaining_ms', greatest(0, floor(extract(epoch from (attempt.deadline - clock_timestamp())) * 1000)),
    'submitted_at', attempt.submitted_at,
    'answers', attempt.answers,
    'legacy', attempt.legacy
  );
end;
$$;

revoke all on function academy_private.chapter_one_attempt(text, integer, integer) from public, anon, authenticated;
grant execute on function academy_private.chapter_one_attempt(text, integer, integer) to authenticated;

create function public.academy_chapter_one_attempt(
  p_action text, p_question integer default null, p_option integer default null
)
returns jsonb language sql security invoker set search_path = '' as $$
  select academy_private.chapter_one_attempt(p_action, p_question, p_option);
$$;

revoke all on function public.academy_chapter_one_attempt(text, integer, integer) from public, anon, authenticated;
grant execute on function public.academy_chapter_one_attempt(text, integer, integer) to authenticated;
