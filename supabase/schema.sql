create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  total_credits integer not null default 0,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_evaluated_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  cadence text not null check (cadence in ('daily', 'weekly', 'monthly')),
  credits integer not null check (
    (cadence = 'daily' and credits = 10) or
    (cadence = 'weekly' and credits = 30) or
    (cadence = 'monthly' and credits = 75)
  ),
  is_completed boolean not null default false,
  period_key text not null,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  log_date date not null,
  total_daily integer not null default 0,
  completed_daily integer not null default 0,
  completion_pct numeric not null default 0,
  goal_met boolean not null default false,
  credits_earned integer not null default 0,
  unique (user_id, log_date)
);

create index if not exists tasks_user_period_idx on public.tasks (user_id, cadence, period_key);
create index if not exists daily_logs_user_date_idx on public.daily_logs (user_id, log_date);

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.daily_logs enable row level security;

drop policy if exists "Profiles are private to their owner" on public.profiles;
drop policy if exists "Users can create their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Users can delete their own profile" on public.profiles;
drop policy if exists "Users can read their own tasks" on public.tasks;
drop policy if exists "Users can create their own tasks" on public.tasks;
drop policy if exists "Users can update their own tasks" on public.tasks;
drop policy if exists "Users can delete their own tasks" on public.tasks;
drop policy if exists "Users can read their own daily logs" on public.daily_logs;
drop policy if exists "Users can create their own daily logs" on public.daily_logs;
drop policy if exists "Users can update their own daily logs" on public.daily_logs;
drop policy if exists "Users can delete their own daily logs" on public.daily_logs;

create policy "Profiles are private to their owner"
  on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users can delete their own profile"
  on public.profiles for delete to authenticated using (auth.uid() = id);

create policy "Users can read their own tasks"
  on public.tasks for select to authenticated using (auth.uid() = user_id);
create policy "Users can create their own tasks"
  on public.tasks for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update their own tasks"
  on public.tasks for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own tasks"
  on public.tasks for delete to authenticated using (auth.uid() = user_id);

create policy "Users can read their own daily logs"
  on public.daily_logs for select to authenticated using (auth.uid() = user_id);
create policy "Users can create their own daily logs"
  on public.daily_logs for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update their own daily logs"
  on public.daily_logs for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own daily logs"
  on public.daily_logs for delete to authenticated using (auth.uid() = user_id);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create or replace function public.refresh_daily_progress(p_log_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_total integer;
  v_completed integer;
  v_pct numeric;
  v_goal_met boolean;
  v_last_evaluated date;
  v_current_streak integer;
  v_longest_streak integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select count(*)::integer,
         count(*) filter (where is_completed)::integer
    into v_total, v_completed
    from public.tasks
   where user_id = v_user_id
     and cadence = 'daily'
     and period_key = to_char(p_log_date, 'YYYY-MM-DD');

  v_pct := case when v_total = 0 then 0 else round((v_completed::numeric / v_total) * 100, 2) end;
  v_goal_met := v_total > 0 and v_pct >= 75;

  insert into public.daily_logs (
    user_id, log_date, total_daily, completed_daily, completion_pct, goal_met
  )
  values (v_user_id, p_log_date, v_total, v_completed, v_pct, v_goal_met)
  on conflict (user_id, log_date) do update
    set total_daily = excluded.total_daily,
        completed_daily = excluded.completed_daily,
        completion_pct = excluded.completion_pct,
        goal_met = excluded.goal_met;

  select last_evaluated_date, current_streak, longest_streak
    into v_last_evaluated, v_current_streak, v_longest_streak
    from public.profiles
   where id = v_user_id
   for update;

  if v_last_evaluated is not null and p_log_date < v_last_evaluated then
    return;
  end if;

  if v_goal_met then
    with recursive streak_days(day) as (
      select p_log_date
       where exists (
         select 1 from public.daily_logs
          where user_id = v_user_id and log_date = p_log_date and goal_met
       )
      union all
      select streak_days.day - 1
        from streak_days
       where exists (
         select 1 from public.daily_logs
          where user_id = v_user_id and log_date = streak_days.day - 1 and goal_met
       )
    )
    select count(*)::integer into v_current_streak from streak_days;
    update public.profiles
       set current_streak = v_current_streak,
           longest_streak = greatest(v_longest_streak, v_current_streak),
           last_evaluated_date = p_log_date
     where id = v_user_id;
  else
    with recursive streak_days(day) as (
      select p_log_date - 1
       where exists (
         select 1 from public.daily_logs
          where user_id = v_user_id and log_date = p_log_date - 1 and goal_met
       )
      union all
      select streak_days.day - 1
        from streak_days
       where exists (
         select 1 from public.daily_logs
          where user_id = v_user_id and log_date = streak_days.day - 1 and goal_met
       )
    )
    select count(*)::integer into v_current_streak from streak_days;
    update public.profiles
       set current_streak = v_current_streak,
           last_evaluated_date = greatest(coalesce(v_last_evaluated, p_log_date), p_log_date)
     where id = v_user_id;
  end if;
end;
$$;

create or replace function public.create_task(
  p_title text,
  p_cadence text,
  p_period_key text,
  p_log_date date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_expected_period text;
  v_task_id uuid;
  v_credits integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_title is null or length(btrim(p_title)) not between 1 and 120 then
    raise exception 'Task title must be between 1 and 120 characters';
  end if;
  if p_cadence is null or p_cadence not in ('daily', 'weekly', 'monthly') then
    raise exception 'Invalid task cadence';
  end if;

  v_expected_period := case p_cadence
    when 'daily' then to_char(p_log_date, 'YYYY-MM-DD')
    when 'weekly' then to_char(p_log_date, 'IYYY-"W"IW')
    when 'monthly' then to_char(p_log_date, 'YYYY-MM')
  end;
  if p_period_key is null or p_period_key <> v_expected_period then
    raise exception 'Task period does not match the selected date';
  end if;
  v_credits := case p_cadence when 'daily' then 10 when 'weekly' then 30 else 75 end;

  insert into public.tasks (user_id, title, cadence, credits, period_key)
  values (v_user_id, btrim(p_title), p_cadence, v_credits, p_period_key)
  returning id into v_task_id;

  perform public.refresh_daily_progress(p_log_date);
  return v_task_id;
end;
$$;

create or replace function public.delete_task(p_task_id uuid, p_log_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_task public.tasks%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_task
    from public.tasks
   where id = p_task_id and user_id = v_user_id
   for update;
  if not found then
    raise exception 'Task not found';
  end if;

  if v_task.is_completed then
    update public.profiles
       set total_credits = greatest(0, total_credits - v_task.credits)
     where id = v_user_id;
    update public.daily_logs
       set credits_earned = greatest(0, credits_earned - v_task.credits)
     where user_id = v_user_id and log_date = p_log_date;
  end if;

  delete from public.tasks where id = p_task_id and user_id = v_user_id;
  perform public.refresh_daily_progress(p_log_date);
end;
$$;

create or replace function public.set_task_completion(
  p_task_id uuid,
  p_is_completed boolean,
  p_log_date date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_task public.tasks%rowtype;
  v_delta integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_task
    from public.tasks
   where id = p_task_id and user_id = v_user_id
   for update;

  if not found then
    raise exception 'Task not found';
  end if;

  if v_task.is_completed is distinct from p_is_completed then
    v_delta := case when p_is_completed then v_task.credits else -v_task.credits end;

    update public.tasks
       set is_completed = p_is_completed,
           completed_at = case when p_is_completed then now() else null end
     where id = p_task_id and user_id = v_user_id;

    update public.profiles
       set total_credits = greatest(0, total_credits + v_delta)
     where id = v_user_id;

    insert into public.daily_logs (user_id, log_date, credits_earned)
    values (v_user_id, p_log_date, greatest(0, v_delta))
    on conflict (user_id, log_date) do update
      set credits_earned = greatest(0, public.daily_logs.credits_earned + v_delta);
  end if;

  perform public.refresh_daily_progress(p_log_date);
end;
$$;

revoke all on function public.refresh_daily_progress(date) from public;
revoke all on function public.create_task(text, text, text, date) from public;
revoke all on function public.delete_task(uuid, date) from public;
revoke all on function public.set_task_completion(uuid, boolean, date) from public;
grant execute on function public.refresh_daily_progress(date) to authenticated;
grant execute on function public.create_task(text, text, text, date) to authenticated;
grant execute on function public.delete_task(uuid, date) to authenticated;
grant execute on function public.set_task_completion(uuid, boolean, date) to authenticated;
