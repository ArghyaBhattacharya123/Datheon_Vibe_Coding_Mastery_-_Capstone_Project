-- Brewpath Security Audit Remediation (Migration 007)
-- Closes direct client table write bypasses, adds order & waitlist rate limits,
-- and locks down waitlist inserts behind a rate-limited SECURITY DEFINER RPC.

-- 1. Drop direct authenticated write policies on mock_orders and ai_usage
--    Authenticated callers can still SELECT their own rows, while all mutations
--    must go strictly through place_mock_order() and consume_ai_quota().
drop policy if exists "mock_orders_insert_own" on public.mock_orders;
drop policy if exists "mock_orders_update_own" on public.mock_orders;
drop policy if exists "ai_usage_insert_own" on public.ai_usage;
drop policy if exists "ai_usage_update_own" on public.ai_usage;
drop policy if exists "ai_usage_delete_own" on public.ai_usage;

revoke insert, update on table public.mock_orders from anon, authenticated;
revoke insert, update, delete on table public.ai_usage from anon, authenticated;

-- 2. Harden place_mock_order with per-user hourly rate limit (max 10 new orders / 60 minutes)
--    Idempotent retries for an existing idempotency_key return the existing order first
--    without counting against or failing the rate limit.
create or replace function public.place_mock_order(
  p_idempotency_key text,
  p_items jsonb
)
returns public.mock_orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.mock_orders;
  v_inserted public.mock_orders;
  v_recent_order_count int := 0;
  v_item jsonb;
  v_slug text;
  v_category text;
  v_size text;
  v_milk text;
  v_sweetness text;
  v_temp text;
  v_note text;
  v_qty_raw text;
  v_qty int;
  v_base numeric(10,2);
  v_size_add numeric(10,2);
  v_milk_add numeric(10,2);
  v_unit_price numeric(10,2);
  v_line_total numeric(10,2);
  v_total numeric(10,2) := 0;
  v_normalized_items jsonb := '[]'::jsonb;
  v_order_code text;
begin
  if v_uid is null then
    raise exception 'Authentication required to place an order';
  end if;

  if p_idempotency_key is null or btrim(p_idempotency_key) = '' then
    raise exception 'Idempotency key is required';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'Order cannot exceed 50 line items';
  end if;

  select *
  into v_existing
  from public.mock_orders
  where user_id = v_uid
    and idempotency_key = p_idempotency_key;

  if found then
    return v_existing;
  end if;

  -- Serialize concurrent first-time orders per user cleanly for hourly rate check
  perform pg_advisory_xact_lock(hashtext('place_mock_order:' || v_uid::text));

  select count(*)::int
  into v_recent_order_count
  from public.mock_orders
  where user_id = v_uid
    and created_at >= now() - interval '60 minutes';

  if v_recent_order_count >= 10 then
    raise exception 'Order rate limit exceeded (maximum 10 orders per hour). Please try again later.';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    if v_item is null or jsonb_typeof(v_item) <> 'object' then
      raise exception 'Malformed order item payload';
    end if;

    v_slug := btrim(coalesce(v_item->>'slug', v_item->>'drinkSlug', ''));
    if v_slug = '' then
      raise exception 'Each order item requires a drink slug';
    end if;

    v_qty_raw := v_item->>'quantity';
    if v_qty_raw is null or btrim(v_qty_raw) !~ '^-?[0-9]+$' then
      raise exception 'Invalid item quantity for %', v_slug;
    end if;

    v_qty := btrim(v_qty_raw)::int;
    if v_qty <= 0 or v_qty > 50 then
      raise exception 'Item quantity must be between 1 and 50';
    end if;

    v_size := coalesce(nullif(btrim(v_item->>'size'), ''), 'Regular');
    if v_size not in ('Regular', 'Large') then
      raise exception 'Invalid cup size: %', v_size;
    end if;

    v_milk := coalesce(nullif(btrim(v_item->>'milk'), ''), 'None');
    if v_milk not in ('Whole', 'Oat', 'Almond', 'Soy', 'None') then
      raise exception 'Invalid milk selection: %', v_milk;
    end if;

    v_sweetness := coalesce(nullif(btrim(v_item->>'sweetness'), ''), '100%');
    if v_sweetness not in ('0%', '50%', '100%') then
      raise exception 'Invalid sweetness level: %', v_sweetness;
    end if;

    v_temp := coalesce(
      nullif(btrim(v_item->>'serveTemperature'), ''),
      nullif(btrim(v_item->>'temperature'), ''),
      'Hot'
    );
    if v_temp not in ('Hot', 'Iced') then
      raise exception 'Invalid serve temperature: %', v_temp;
    end if;

    v_note := left(btrim(coalesce(v_item->>'baristaNote', '')), 240);

    select c.category
    into v_category
    from (
      values
      ('espresso', 'hot'),
      ('doppio', 'hot'),
      ('ristretto', 'hot'),
      ('lungo', 'hot'),
      ('americano', 'hot'),
      ('long-black', 'hot'),
      ('filter-drip-coffee', 'hot'),
      ('pour-over', 'hot'),
      ('french-press', 'hot'),
      ('moka-pot-coffee', 'hot'),
      ('aeropress', 'hot'),
      ('siphon-coffee', 'hot'),
      ('red-eye', 'hot'),
      ('espresso-romano', 'hot'),
      ('canadiano', 'hot'),
      ('espresso-macchiato', 'hot'),
      ('cortado', 'hot'),
      ('piccolo-latte', 'hot'),
      ('flat-white', 'hot'),
      ('cappuccino', 'hot'),
      ('wet-dry-cappuccino', 'hot'),
      ('caffe-latte', 'hot'),
      ('latte-macchiato', 'hot'),
      ('gibraltar', 'hot'),
      ('breve', 'hot'),
      ('caffe-mocha', 'hot'),
      ('white-mocha', 'hot'),
      ('espresso-con-panna', 'hot'),
      ('vienna-coffee', 'hot'),
      ('marocchino', 'hot'),
      ('bicerin', 'hot'),
      ('dirty-chai', 'hot'),
      ('turkish-coffee', 'hot'),
      ('arabic-qahwa', 'hot'),
      ('indian-filter-coffee', 'hot'),
      ('cafe-au-lait', 'hot'),
      ('cafe-con-leche', 'hot'),
      ('cafe-bombon', 'hot'),
      ('ca-phe-sua-nong', 'hot'),
      ('vietnamese-egg-coffee', 'hot'),
      ('kopi-tubruk', 'hot'),
      ('kopi-tarik', 'hot'),
      ('kopi-gu-you', 'hot'),
      ('cafe-de-olla', 'hot'),
      ('cafe-touba', 'hot'),
      ('kaffeost', 'hot'),
      ('yazdi-coffee', 'hot'),
      ('double-double', 'hot'),
      ('iced-coffee', 'cold'),
      ('iced-americano', 'cold'),
      ('iced-long-black', 'cold'),
      ('cold-brew', 'cold'),
      ('kyoto-style-cold-brew', 'cold'),
      ('nitro-cold-brew', 'cold'),
      ('flash-brew', 'cold'),
      ('espresso-tonic', 'cold'),
      ('mazagran', 'cold'),
      ('iced-romano', 'cold'),
      ('iced-latte', 'cold'),
      ('iced-cappuccino', 'cold'),
      ('iced-flat-white', 'cold'),
      ('iced-macchiato', 'cold'),
      ('iced-mocha', 'cold'),
      ('cold-brew-latte', 'cold'),
      ('vietnamese-iced-coffee', 'cold'),
      ('spanish-iced-latte', 'cold'),
      ('dalgona-coffee', 'cold'),
      ('coffee-milk', 'cold'),
      ('greek-frappe', 'cold'),
      ('freddo-espresso', 'cold'),
      ('freddo-cappuccino', 'cold'),
      ('caffe-shakerato', 'cold'),
      ('ice-blended-coffee', 'cold'),
      ('affogato', 'cold'),
      ('eiskaffee', 'cold'),
      ('kopi-alpukat', 'cold'),
      ('coffee-smoothie', 'cold'),
      ('irish-coffee', 'alcoholic'),
      ('caffe-corretto', 'alcoholic'),
      ('carajillo', 'alcoholic'),
      ('barraquito', 'alcoholic'),
      ('pharisaer', 'alcoholic'),
      ('rudesheimer-kaffee', 'alcoholic'),
      ('kaisermelange', 'alcoholic'),
      ('fiaker', 'alcoholic'),
      ('cafe-maria-theresia', 'alcoholic'),
      ('spanish-coffee-flamed', 'alcoholic'),
      ('mexican-coffee', 'alcoholic'),
      ('kentucky-coffee', 'alcoholic'),
      ('highland-gaelic-coffee', 'alcoholic'),
      ('cafe-royale', 'alcoholic'),
      ('cafe-brulot', 'alcoholic'),
      ('kafi-luz', 'alcoholic'),
      ('amaretto-coffee', 'alcoholic'),
      ('baileys-coffee', 'alcoholic'),
      ('nutty-irishman', 'alcoholic'),
      ('keoke-coffee', 'alcoholic'),
      ('cafe-com-cheirinho', 'alcoholic'),
      ('espresso-martini', 'alcoholic'),
      ('black-russian', 'alcoholic'),
      ('white-russian', 'alcoholic'),
      ('cold-brew-old-fashioned', 'alcoholic'),
      ('iced-carajillo', 'alcoholic'),
      ('revolver', 'alcoholic'),
      ('mudslide', 'alcoholic'),
      ('bushwacker', 'alcoholic'),
      ('espresso-margarita', 'alcoholic'),
      ('coffee-negroni', 'alcoholic'),
      ('b-52', 'alcoholic'),
      ('mind-eraser', 'alcoholic'),
      ('sicilian', 'alcoholic')
    ) as c(slug, category)
    where c.slug = v_slug;

    if v_category is null then
      raise exception 'Unknown coffee slug: %', v_slug;
    end if;

    v_base := case v_category
      when 'alcoholic' then 11.50
      when 'cold' then 5.00
      else 4.50
    end;
    v_size_add := case when v_size = 'Large' then 0.75 else 0.00 end;
    v_milk_add := case when v_milk in ('Oat', 'Almond', 'Soy') then 0.65 else 0.00 end;
    v_unit_price := round(v_base + v_size_add + v_milk_add, 2);
    v_line_total := round(v_unit_price * v_qty, 2);
    v_total := round(v_total + v_line_total, 2);

    v_normalized_items := v_normalized_items || jsonb_build_array(
      jsonb_build_object(
        'slug', v_slug,
        'category', v_category,
        'quantity', v_qty,
        'size', v_size,
        'milk', v_milk,
        'sweetness', v_sweetness,
        'temperature', v_temp,
        'baristaNote', v_note,
        'unitPrice', v_unit_price,
        'lineTotal', v_line_total
      )
    );
  end loop;

  v_order_code := 'BP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.mock_orders (
    order_code,
    user_id,
    idempotency_key,
    items,
    total_amount,
    status
  )
  values (
    v_order_code,
    v_uid,
    p_idempotency_key,
    v_normalized_items,
    v_total,
    'placed'
  )
  on conflict (user_id, idempotency_key) do nothing
  returning * into v_inserted;

  if v_inserted.id is null then
    select *
    into v_inserted
    from public.mock_orders
    where user_id = v_uid
      and idempotency_key = p_idempotency_key;
  end if;

  return v_inserted;
end;
$$;

revoke all on function public.place_mock_order(text, jsonb) from public, anon;
grant execute on function public.place_mock_order(text, jsonb) to authenticated;

-- 3. Lock down direct waitlist table inserts & enforce Postgres-backed rate limit (max 5 req / 15 min per IP hash)
drop policy if exists "waitlist_insert_public" on public.waitlist;
revoke all on table public.waitlist from public, anon, authenticated;

create or replace function public.submit_waitlist_entry(
  p_name text,
  p_email text,
  p_mood text default null,
  p_ip_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bucket text;
  v_limit int := 5;
  v_window interval := interval '15 minutes';
  v_now timestamptz := now();
  v_count int;
  v_start timestamptz;
  v_retry int;
  v_clean_name text := left(btrim(coalesce(p_name, '')), 80);
  v_clean_email text := lower(btrim(coalesce(p_email, '')));
  v_clean_mood text := nullif(left(btrim(coalesce(p_mood, '')), 40), '');
begin
  if p_ip_hash is null or length(btrim(p_ip_hash)) < 16 then
    return jsonb_build_object('ok', false, 'rateLimited', true, 'retryAfterSeconds', 900);
  end if;

  v_bucket := 'waitlist_ip:' || left(btrim(p_ip_hash), 64);

  insert into public.barista_rate_limits (bucket_key, request_count, window_start)
  values (v_bucket, 1, v_now)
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
    return jsonb_build_object('ok', false, 'rateLimited', true, 'retryAfterSeconds', v_retry);
  end if;

  if char_length(v_clean_name) < 2 then
    raise exception 'Invalid name length';
  end if;

  if v_clean_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or char_length(v_clean_email) > 254 then
    raise exception 'Invalid email format';
  end if;

  begin
    insert into public.waitlist (name, email, mood)
    values (v_clean_name, v_clean_email, v_clean_mood);
  exception when unique_violation then
    return jsonb_build_object('ok', true, 'alreadySubscribed', true);
  end;

  return jsonb_build_object('ok', true, 'alreadySubscribed', false);
end;
$$;

revoke all on function public.submit_waitlist_entry(text, text, text, text) from public;
grant execute on function public.submit_waitlist_entry(text, text, text, text) to anon, authenticated;
