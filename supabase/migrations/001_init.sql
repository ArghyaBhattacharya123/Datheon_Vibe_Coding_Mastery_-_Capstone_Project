-- Brewpath Task 2 Initial Schema, RLS, View & RPCs
-- Project ref: xodomjmcricuwyegcdal

create extension if not exists pgcrypto;

-- 1. waitlist: public signup capture (insert allowed for anon/authenticated; no public select)
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  mood text,
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

drop policy if exists "waitlist_insert_public" on public.waitlist;
create policy "waitlist_insert_public"
  on public.waitlist
  for insert
  to anon, authenticated
  with check (true);

-- 2. brew_entries: user tasting journal & saved drinks (strict per-user RLS + Realtime)
create table if not exists public.brew_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  drink_slug text not null,
  drink_name text not null,
  recommendation_id text,
  rating int check (rating between 1 and 5),
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, recommendation_id)
);

alter table public.brew_entries enable row level security;

create index if not exists brew_entries_user_created_idx
  on public.brew_entries (user_id, created_at desc);

drop policy if exists "brew_entries_select_own" on public.brew_entries;
create policy "brew_entries_select_own"
  on public.brew_entries
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "brew_entries_insert_own" on public.brew_entries;
create policy "brew_entries_insert_own"
  on public.brew_entries
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "brew_entries_update_own" on public.brew_entries;
create policy "brew_entries_update_own"
  on public.brew_entries
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "brew_entries_delete_own" on public.brew_entries;
create policy "brew_entries_delete_own"
  on public.brew_entries
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'brew_entries'
  ) then
    alter publication supabase_realtime add table public.brew_entries;
  end if;
end $$;

-- 3. recommendations: logged AI Barista / rule-based drink matches
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  mood text,
  preferences jsonb,
  recommended_slug text not null,
  source text not null check (source in ('gemini', 'rules')),
  created_at timestamptz not null default now()
);

alter table public.recommendations enable row level security;

create index if not exists recommendations_user_created_idx
  on public.recommendations (user_id, created_at desc);

drop policy if exists "recommendations_select_own" on public.recommendations;
create policy "recommendations_select_own"
  on public.recommendations
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "recommendations_insert_own" on public.recommendations;
create policy "recommendations_insert_own"
  on public.recommendations
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "recommendations_update_own" on public.recommendations;
create policy "recommendations_update_own"
  on public.recommendations
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "recommendations_delete_own" on public.recommendations;
create policy "recommendations_delete_own"
  on public.recommendations
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4. mock_orders: idempotent simulated café orders
create table if not exists public.mock_orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  idempotency_key text not null,
  items jsonb not null,
  total_amount numeric(10,2) not null check (total_amount >= 0),
  status text not null default 'placed',
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

alter table public.mock_orders enable row level security;

create index if not exists mock_orders_user_created_idx
  on public.mock_orders (user_id, created_at desc);

drop policy if exists "mock_orders_select_own" on public.mock_orders;
create policy "mock_orders_select_own"
  on public.mock_orders
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "mock_orders_insert_own" on public.mock_orders;
create policy "mock_orders_insert_own"
  on public.mock_orders
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "mock_orders_update_own" on public.mock_orders;
create policy "mock_orders_update_own"
  on public.mock_orders
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "mock_orders_delete_own" on public.mock_orders;
create policy "mock_orders_delete_own"
  on public.mock_orders
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 5. ai_usage: per-user 24h rolling Gemini quota tracker
create table if not exists public.ai_usage (
  user_id uuid primary key references auth.users(id) on delete cascade,
  request_count int not null default 0,
  window_start timestamptz not null default now()
);

alter table public.ai_usage enable row level security;

drop policy if exists "ai_usage_select_own" on public.ai_usage;
create policy "ai_usage_select_own"
  on public.ai_usage
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ai_usage_insert_own" on public.ai_usage;
create policy "ai_usage_insert_own"
  on public.ai_usage
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "ai_usage_update_own" on public.ai_usage;
create policy "ai_usage_update_own"
  on public.ai_usage
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ai_usage_delete_own" on public.ai_usage;
create policy "ai_usage_delete_own"
  on public.ai_usage
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 6. View: mock_orders_export (invoker security respects caller RLS)
create or replace view public.mock_orders_export
with (security_invoker = true) as
select
  order_code,
  items,
  total_amount,
  status,
  created_at
from public.mock_orders;

grant select on public.mock_orders_export to authenticated;

-- 7. RPC: place_mock_order (server-side slug validation, price calculation & idempotency)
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
  v_item jsonb;
  v_slug text;
  v_category text;
  v_size text;
  v_milk text;
  v_sweetness text;
  v_temp text;
  v_note text;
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

  select *
  into v_existing
  from public.mock_orders
  where user_id = v_uid
    and idempotency_key = p_idempotency_key;

  if found then
    return v_existing;
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_slug := coalesce(v_item->>'slug', v_item->>'drinkSlug', '');
    v_qty := greatest(1, least(50, coalesce((v_item->>'quantity')::int, 1)));
    v_size := case when coalesce(v_item->>'size', 'Regular') = 'Large' then 'Large' else 'Regular' end;
    v_milk := case
      when coalesce(v_item->>'milk', 'None') in ('Whole', 'Oat', 'Almond', 'Soy', 'None')
        then coalesce(v_item->>'milk', 'None')
      else 'Whole'
    end;
    v_sweetness := case
      when coalesce(v_item->>'sweetness', '100%') in ('0%', '50%', '100%')
        then coalesce(v_item->>'sweetness', '100%')
      else '100%'
    end;
    v_temp := case
      when coalesce(v_item->>'serveTemperature', v_item->>'temperature', 'Hot') in ('Hot', 'Iced')
        then coalesce(v_item->>'serveTemperature', v_item->>'temperature', 'Hot')
      else 'Hot'
    end;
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

-- 8. RPC: consume_ai_quota (atomic 24h window reset + 20 req limit)
create or replace function public.consume_ai_quota()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_remaining int;
begin
  if v_uid is null then
    return jsonb_build_object('allowed', false, 'remaining', 0);
  end if;

  insert into public.ai_usage (user_id, request_count, window_start)
  values (v_uid, 0, now())
  on conflict (user_id) do nothing;

  update public.ai_usage
  set
    request_count = case
      when window_start < now() - interval '24 hours' then 1
      when request_count < 20 then request_count + 1
      else request_count
    end,
    window_start = case
      when window_start < now() - interval '24 hours' then now()
      else window_start
    end
  where user_id = v_uid
    and (window_start < now() - interval '24 hours' or request_count < 20)
  returning greatest(0, 20 - request_count) into v_remaining;

  if found then
    return jsonb_build_object('allowed', true, 'remaining', v_remaining);
  end if;

  return jsonb_build_object('allowed', false, 'remaining', 0);
end;
$$;

revoke all on function public.consume_ai_quota() from public, anon;
grant execute on function public.consume_ai_quota() to authenticated;
