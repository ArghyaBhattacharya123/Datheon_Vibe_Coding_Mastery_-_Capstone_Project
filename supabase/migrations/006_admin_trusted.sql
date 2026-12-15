-- Brewpath Trusted Single-Admin Hardening (Migration 006)
-- Drops self-assignment (claim_admin_role), public slot probe (is_admin_slot_available),
-- and app-level admin self-delete (admin_delete_self).
--
-- MANUAL ADMIN ASSIGNMENT (run separately in Supabase SQL Editor with your user UUID):
--   insert into public.admin_registry (singleton_key, admin_user_id, admin_email)
--   select true, id, email from auth.users where id = '<YOUR_ADMIN_USER_UUID>'
--   on conflict (singleton_key) do update
--     set admin_user_id = excluded.admin_user_id,
--         admin_email = excluded.admin_email;

-- 1. Drop unsafe / deprecated self-service admin RPCs
drop function if exists public.claim_admin_role();
drop function if exists public.is_admin_slot_available();
drop function if exists public.admin_delete_self();

-- 2. Lock down admin_registry table strictly against anon and authenticated
alter table public.admin_registry enable row level security;
revoke all on table public.admin_registry from public, anon, authenticated;

-- 3. Trusted admin verification RPC (strictly checks auth.uid() against admin_registry; zero metadata trust)
-- Note: After enrolling TOTP MFA on your admin account, uncomment the aal2 guard below
-- (and inside each admin_* function) to require a verified second factor on every admin check:
--   and coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
create or replace function public.check_is_current_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    auth.uid() is not null
    and exists (
      select 1
      from public.admin_registry
      where admin_user_id = auth.uid()
    ),
    false
  );
$$;

revoke all on function public.check_is_current_admin() from public, anon;
grant execute on function public.check_is_current_admin() to authenticated;

-- 4. Admin Dashboard Overview (checks auth.uid() against admin_registry directly inside function)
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

-- 6. Admin Bulk History Cleanup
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

-- 7. Admin Delete Non-Admin User (explicitly blocks deleting self or any admin_registry user)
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

  if p_target_user_id = v_uid or exists (
    select 1 from public.admin_registry where admin_user_id = p_target_user_id
  ) then
    raise exception 'Administrator accounts cannot be deleted from user management';
  end if;

  delete from auth.users where id = p_target_user_id;
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end;
$$;

revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;
