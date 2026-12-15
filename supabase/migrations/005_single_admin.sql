-- Brewpath Single-Admin Account Lock & Admin Management RPCs
-- Enforces at most one admin row at the Postgres level via singleton_key = true.
-- Keeps all privileged user and data management inside authenticated, admin-locked SECURITY DEFINER RPCs
-- so zero elevated API keys are needed or referenced anywhere in application code.

create table if not exists public.admin_registry (
  singleton_key boolean primary key default true check (singleton_key = true),
  admin_user_id uuid unique not null references auth.users(id) on delete cascade,
  admin_email text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_registry enable row level security;

revoke all on table public.admin_registry from public, anon, authenticated;

-- 1. Public check: is the single-admin slot still unclaimed?
create or replace function public.is_admin_slot_available()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (select 1 from public.admin_registry);
$$;

revoke all on function public.is_admin_slot_available() from public;
grant execute on function public.is_admin_slot_available() to anon, authenticated;

-- 2. Authenticated check: atomically claim the single-admin slot if unclaimed
create or replace function public.claim_admin_role()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_rows int := 0;
begin
  if v_uid is null then
    return false;
  end if;

  select email into v_email
  from auth.users
  where id = v_uid;

  if v_email is null or btrim(v_email) = '' then
    return false;
  end if;

  insert into public.admin_registry (singleton_key, admin_user_id, admin_email)
  values (true, v_uid, btrim(v_email))
  on conflict (singleton_key) do nothing;

  get diagnostics v_rows = row_count;
  return v_rows = 1;
end;
$$;

revoke all on function public.claim_admin_role() from public, anon;
grant execute on function public.claim_admin_role() to authenticated;

-- 3. Authenticated check: does the caller hold the active admin slot?
create or replace function public.check_is_current_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    exists (
      select 1
      from public.admin_registry
      where admin_user_id = auth.uid()
    ),
    false
  );
$$;

revoke all on function public.check_is_current_admin() from public, anon;
grant execute on function public.check_is_current_admin() to authenticated;

-- 4. Admin Dashboard Overview (strictly verifies current admin)
create or replace function public.admin_get_dashboard()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_counts jsonb;
  v_users jsonb;
  v_orders jsonb;
  v_entries jsonb;
  v_recs jsonb;
  v_waitlist jsonb;
begin
  if v_uid is null or not exists (
    select 1 from public.admin_registry where admin_user_id = v_uid
  ) then
    raise exception 'Forbidden: administrator access required';
  end if;

  select jsonb_build_object(
    'users', (select count(*)::int from auth.users),
    'mock_orders', (select count(*)::int from public.mock_orders),
    'brew_entries', (select count(*)::int from public.brew_entries),
    'recommendations', (select count(*)::int from public.recommendations),
    'waitlist', (select count(*)::int from public.waitlist),
    'ai_usage', (select count(*)::int from public.ai_usage),
    'barista_rate_limits', (select count(*)::int from public.barista_rate_limits)
  ) into v_counts;

  select coalesce(jsonb_agg(u_row order by u_row.created_at desc), '[]'::jsonb)
  into v_users
  from (
    select
      u.id,
      coalesce(u.email, '') as email,
      coalesce(u.raw_user_meta_data->>'full_name', '') as name,
      u.created_at,
      u.last_sign_in_at,
      u.email_confirmed_at,
      exists (
        select 1 from public.admin_registry ar where ar.admin_user_id = u.id
      ) as is_admin
    from auth.users u
    order by u.created_at desc
    limit 200
  ) as u_row;

  select coalesce(jsonb_agg(o_row order by o_row.created_at desc), '[]'::jsonb)
  into v_orders
  from (
    select
      o.id,
      o.order_code,
      o.user_id,
      coalesce(u.email, 'Deleted User') as user_email,
      o.items,
      o.total_amount,
      o.status,
      o.created_at
    from public.mock_orders o
    left join auth.users u on u.id = o.user_id
    order by o.created_at desc
    limit 200
  ) as o_row;

  select coalesce(jsonb_agg(e_row order by e_row.created_at desc), '[]'::jsonb)
  into v_entries
  from (
    select
      e.id,
      e.user_id,
      coalesce(u.email, 'Deleted User') as user_email,
      e.drink_slug,
      e.drink_name,
      e.rating,
      coalesce(e.notes, '') as notes,
      e.created_at
    from public.brew_entries e
    left join auth.users u on u.id = e.user_id
    order by e.created_at desc
    limit 200
  ) as e_row;

  select coalesce(jsonb_agg(r_row order by r_row.created_at desc), '[]'::jsonb)
  into v_recs
  from (
    select
      r.id,
      r.user_id,
      coalesce(u.email, 'Guest') as user_email,
      coalesce(r.mood, '') as mood,
      r.recommended_slug,
      r.source,
      r.created_at
    from public.recommendations r
    left join auth.users u on u.id = r.user_id
    order by r.created_at desc
    limit 200
  ) as r_row;

  select coalesce(jsonb_agg(w_row order by w_row.created_at desc), '[]'::jsonb)
  into v_waitlist
  from (
    select
      w.id,
      w.name,
      w.email,
      coalesce(w.mood, '') as mood,
      w.created_at
    from public.waitlist w
    order by w.created_at desc
    limit 200
  ) as w_row;

  return jsonb_build_object(
    'counts', v_counts,
    'users', v_users,
    'orders', v_orders,
    'brew_entries', v_entries,
    'recommendations', v_recs,
    'waitlist', v_waitlist
  );
end;
$$;

revoke all on function public.admin_get_dashboard() from public, anon;
grant execute on function public.admin_get_dashboard() to authenticated;

-- 5. Admin Single-Record Deletion
create or replace function public.admin_delete_record(
  p_table text,
  p_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rows int := 0;
begin
  if v_uid is null or not exists (
    select 1 from public.admin_registry where admin_user_id = v_uid
  ) then
    raise exception 'Forbidden: administrator access required';
  end if;

  if p_table = 'mock_orders' then
    delete from public.mock_orders where id = p_id;
  elsif p_table = 'brew_entries' then
    delete from public.brew_entries where id = p_id;
  elsif p_table = 'recommendations' then
    delete from public.recommendations where id = p_id;
  elsif p_table = 'waitlist' then
    delete from public.waitlist where id = p_id;
  else
    raise exception 'Invalid target table: %', p_table;
  end if;

  get diagnostics v_rows = row_count;
  return v_rows > 0;
end;
$$;

revoke all on function public.admin_delete_record(text, uuid) from public, anon;
grant execute on function public.admin_delete_record(text, uuid) to authenticated;

-- 6. Admin Bulk History / Old Record Cleanup
create or replace function public.admin_clear_history(
  p_scope text,
  p_older_than_days int default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_cutoff timestamptz := case
    when coalesce(p_older_than_days, 0) > 0
      then now() - make_interval(days => p_older_than_days)
    else 'infinity'::timestamptz
  end;
  v_rows int := 0;
  v_total int := 0;
begin
  if v_uid is null or not exists (
    select 1 from public.admin_registry where admin_user_id = v_uid
  ) then
    raise exception 'Forbidden: administrator access required';
  end if;

  if p_older_than_days < 0 or p_older_than_days > 3650 then
    raise exception 'Invalid day window';
  end if;

  if p_scope in ('mock_orders', 'all_history') then
    delete from public.mock_orders where created_at < v_cutoff;
    get diagnostics v_rows = row_count;
    v_total := v_total + v_rows;
  end if;

  if p_scope in ('brew_entries', 'all_history') then
    delete from public.brew_entries where created_at < v_cutoff;
    get diagnostics v_rows = row_count;
    v_total := v_total + v_rows;
  end if;

  if p_scope in ('recommendations', 'all_history') then
    delete from public.recommendations where created_at < v_cutoff;
    get diagnostics v_rows = row_count;
    v_total := v_total + v_rows;
  end if;

  if p_scope in ('waitlist', 'all_history') then
    delete from public.waitlist where created_at < v_cutoff;
    get diagnostics v_rows = row_count;
    v_total := v_total + v_rows;
  end if;

  if p_scope not in ('mock_orders', 'brew_entries', 'recommendations', 'waitlist', 'all_history') then
    raise exception 'Invalid cleanup scope: %', p_scope;
  end if;

  return jsonb_build_object('deleted', v_total);
end;
$$;

revoke all on function public.admin_clear_history(text, int) from public, anon;
grant execute on function public.admin_clear_history(text, int) to authenticated;

-- 7. Admin Delete Non-Admin User (cascades user rows cleanly via auth.users FK)
create or replace function public.admin_delete_user(
  p_target_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rows int := 0;
begin
  if v_uid is null or not exists (
    select 1 from public.admin_registry where admin_user_id = v_uid
  ) then
    raise exception 'Forbidden: administrator access required';
  end if;

  if p_target_user_id is null then
    raise exception 'Target user ID is required';
  end if;

  if p_target_user_id = v_uid then
    raise exception 'Cannot delete active admin from general user management; use Delete Admin Account instead';
  end if;

  delete from auth.users where id = p_target_user_id;
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end;
$$;

revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- 8. Admin Self-Delete (deletes auth.users row -> cascades admin_registry -> re-opens admin slot)
create or replace function public.admin_delete_self()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rows int := 0;
begin
  if v_uid is null or not exists (
    select 1 from public.admin_registry where admin_user_id = v_uid
  ) then
    raise exception 'Forbidden: administrator access required';
  end if;

  delete from auth.users where id = v_uid;
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end;
$$;

revoke all on function public.admin_delete_self() from public, anon;
grant execute on function public.admin_delete_self() to authenticated;
