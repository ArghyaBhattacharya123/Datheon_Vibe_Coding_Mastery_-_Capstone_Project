-- Brewpath Individual Indian Rupee (₹) Drink Pricing (Migration 008)
-- Replaces flat category USD pricing inside public.place_mock_order with
-- per-drink INR base pricing (+40 Large, +50 Oat/Almond/Soy milk) while
-- preserving all security, advisory lock, 10 orders / 60 min rate limit,
-- strict quantity/modifier validation, and idempotency guarantees from 007.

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

    v_category := null;
    v_base := null;

    select c.category, c.base_price_inr
    into v_category, v_base
    from (
      values
      -- Hot & Warm (48)
      ('espresso', 'hot', 140.00),
      ('doppio', 'hot', 165.00),
      ('ristretto', 'hot', 145.00),
      ('lungo', 'hot', 155.00),
      ('americano', 'hot', 185.00),
      ('long-black', 'hot', 190.00),
      ('filter-drip-coffee', 'hot', 175.00),
      ('pour-over', 'hot', 240.00),
      ('french-press', 'hot', 220.00),
      ('moka-pot-coffee', 'hot', 195.00),
      ('aeropress', 'hot', 230.00),
      ('siphon-coffee', 'hot', 280.00),
      ('red-eye', 'hot', 215.00),
      ('espresso-romano', 'hot', 165.00),
      ('canadiano', 'hot', 195.00),
      ('espresso-macchiato', 'hot', 175.00),
      ('cortado', 'hot', 200.00),
      ('piccolo-latte', 'hot', 205.00),
      ('flat-white', 'hot', 235.00),
      ('cappuccino', 'hot', 225.00),
      ('wet-dry-cappuccino', 'hot', 230.00),
      ('caffe-latte', 'hot', 235.00),
      ('latte-macchiato', 'hot', 240.00),
      ('gibraltar', 'hot', 210.00),
      ('breve', 'hot', 250.00),
      ('caffe-mocha', 'hot', 265.00),
      ('white-mocha', 'hot', 275.00),
      ('espresso-con-panna', 'hot', 190.00),
      ('vienna-coffee', 'hot', 255.00),
      ('marocchino', 'hot', 220.00),
      ('bicerin', 'hot', 270.00),
      ('dirty-chai', 'hot', 250.00),
      ('turkish-coffee', 'hot', 220.00),
      ('arabic-qahwa', 'hot', 230.00),
      ('indian-filter-coffee', 'hot', 150.00),
      ('cafe-au-lait', 'hot', 215.00),
      ('cafe-con-leche', 'hot', 220.00),
      ('cafe-bombon', 'hot', 225.00),
      ('ca-phe-sua-nong', 'hot', 235.00),
      ('vietnamese-egg-coffee', 'hot', 265.00),
      ('kopi-tubruk', 'hot', 175.00),
      ('kopi-tarik', 'hot', 195.00),
      ('kopi-gu-you', 'hot', 220.00),
      ('cafe-de-olla', 'hot', 215.00),
      ('cafe-touba', 'hot', 210.00),
      ('kaffeost', 'hot', 250.00),
      ('yazdi-coffee', 'hot', 230.00),
      ('double-double', 'hot', 190.00),
      -- Cold & Iced (29)
      ('iced-coffee', 'cold', 195.00),
      ('iced-americano', 'cold', 210.00),
      ('iced-long-black', 'cold', 215.00),
      ('cold-brew', 'cold', 250.00),
      ('kyoto-style-cold-brew', 'cold', 295.00),
      ('nitro-cold-brew', 'cold', 290.00),
      ('flash-brew', 'cold', 245.00),
      ('espresso-tonic', 'cold', 265.00),
      ('mazagran', 'cold', 235.00),
      ('iced-romano', 'cold', 210.00),
      ('iced-latte', 'cold', 255.00),
      ('iced-cappuccino', 'cold', 250.00),
      ('iced-flat-white', 'cold', 260.00),
      ('iced-macchiato', 'cold', 265.00),
      ('iced-mocha', 'cold', 285.00),
      ('cold-brew-latte', 'cold', 275.00),
      ('vietnamese-iced-coffee', 'cold', 265.00),
      ('spanish-iced-latte', 'cold', 275.00),
      ('dalgona-coffee', 'cold', 245.00),
      ('coffee-milk', 'cold', 210.00),
      ('greek-frappe', 'cold', 255.00),
      ('freddo-espresso', 'cold', 235.00),
      ('freddo-cappuccino', 'cold', 260.00),
      ('caffe-shakerato', 'cold', 245.00),
      ('ice-blended-coffee', 'cold', 295.00),
      ('affogato', 'cold', 280.00),
      ('eiskaffee', 'cold', 310.00),
      ('kopi-alpukat', 'cold', 330.00),
      ('coffee-smoothie', 'cold', 315.00),
      -- Alcoholic 18+ (34)
      ('irish-coffee', 'alcoholic', 480.00),
      ('caffe-corretto', 'alcoholic', 420.00),
      ('carajillo', 'alcoholic', 460.00),
      ('barraquito', 'alcoholic', 490.00),
      ('pharisaer', 'alcoholic', 470.00),
      ('rudesheimer-kaffee', 'alcoholic', 520.00),
      ('kaisermelange', 'alcoholic', 510.00),
      ('fiaker', 'alcoholic', 475.00),
      ('cafe-maria-theresia', 'alcoholic', 495.00),
      ('spanish-coffee-flamed', 'alcoholic', 540.00),
      ('mexican-coffee', 'alcoholic', 485.00),
      ('kentucky-coffee', 'alcoholic', 495.00),
      ('highland-gaelic-coffee', 'alcoholic', 510.00),
      ('cafe-royale', 'alcoholic', 515.00),
      ('cafe-brulot', 'alcoholic', 535.00),
      ('kafi-luz', 'alcoholic', 465.00),
      ('amaretto-coffee', 'alcoholic', 480.00),
      ('baileys-coffee', 'alcoholic', 495.00),
      ('nutty-irishman', 'alcoholic', 515.00),
      ('keoke-coffee', 'alcoholic', 500.00),
      ('cafe-com-cheirinho', 'alcoholic', 450.00),
      ('espresso-martini', 'alcoholic', 560.00),
      ('black-russian', 'alcoholic', 490.00),
      ('white-russian', 'alcoholic', 520.00),
      ('cold-brew-old-fashioned', 'alcoholic', 580.00),
      ('iced-carajillo', 'alcoholic', 495.00),
      ('revolver', 'alcoholic', 575.00),
      ('mudslide', 'alcoholic', 550.00),
      ('bushwacker', 'alcoholic', 565.00),
      ('espresso-margarita', 'alcoholic', 560.00),
      ('coffee-negroni', 'alcoholic', 585.00),
      ('b-52', 'alcoholic', 470.00),
      ('mind-eraser', 'alcoholic', 510.00),
      ('sicilian', 'alcoholic', 530.00)
    ) as c(slug, category, base_price_inr)
    where c.slug = v_slug;

    if v_category is null or v_base is null then
      raise exception 'Unknown coffee slug: %', v_slug;
    end if;

    -- Server-side INR pricing only (ignores any client-submitted prices)
    v_size_add := case when v_size = 'Large' then 40.00 else 0.00 end;
    v_milk_add := case when v_milk in ('Oat', 'Almond', 'Soy') then 50.00 else 0.00 end;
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
