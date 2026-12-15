-- Brewpath: Postgres-backed rate limiting for /api/barista (Layer 0)
-- Tracks per-IP-hash and per-authenticated-user rolling 60-second request buckets.

create table if not exists public.barista_rate_limits (
  bucket_key text primary key,
  request_count int not null default 0,
  window_start timestamptz not null default now()
);

alter table public.barista_rate_limits enable row level security;

revoke all on table public.barista_rate_limits from public, anon, authenticated;

create or replace function public.check_barista_rate_limit(
  p_ip_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ip_bucket text;
  v_user_bucket text;
  v_limit int := 20;
  v_window interval := interval '60 seconds';
  v_now timestamptz := now();
  v_count int;
  v_start timestamptz;
  v_retry int;
begin
  if p_ip_hash is null or length(btrim(p_ip_hash)) < 16 then
    return jsonb_build_object('allowed', false, 'retryAfterSeconds', 60);
  end if;

  v_ip_bucket := 'ip:' || left(btrim(p_ip_hash), 64);

  insert into public.barista_rate_limits (bucket_key, request_count, window_start)
  values (v_ip_bucket, 1, v_now)
  on conflict (bucket_key) do update
    set
      request_count = case
        when barista_rate_limits.window_start < v_now - v_window then 1
        when barista_rate_limits.request_count <= v_limit then barista_rate_limits.request_count + 1
        else barista_rate_limits.request_count
      end,
      window_start = case
        when barista_rate_limits.window_start < v_now - v_window then v_now
        else barista_rate_limits.window_start
      end
  returning request_count, window_start into v_count, v_start;

  if v_count > v_limit then
    v_retry := greatest(1, ceil(extract(epoch from (v_start + v_window - v_now)))::int);
    return jsonb_build_object('allowed', false, 'retryAfterSeconds', v_retry);
  end if;

  if v_uid is not null then
    v_user_bucket := 'user:' || v_uid::text;

    insert into public.barista_rate_limits (bucket_key, request_count, window_start)
    values (v_user_bucket, 1, v_now)
    on conflict (bucket_key) do update
      set
        request_count = case
          when barista_rate_limits.window_start < v_now - v_window then 1
          when barista_rate_limits.request_count <= v_limit then barista_rate_limits.request_count + 1
          else barista_rate_limits.request_count
        end,
        window_start = case
          when barista_rate_limits.window_start < v_now - v_window then v_now
          else barista_rate_limits.window_start
        end
    returning request_count, window_start into v_count, v_start;

    if v_count > v_limit then
      v_retry := greatest(1, ceil(extract(epoch from (v_start + v_window - v_now)))::int);
      return jsonb_build_object('allowed', false, 'retryAfterSeconds', v_retry);
    end if;
  end if;

  return jsonb_build_object('allowed', true, 'retryAfterSeconds', 0);
end;
$$;

revoke all on function public.check_barista_rate_limit(text) from public;
grant execute on function public.check_barista_rate_limit(text) to anon, authenticated;
