-- Brewpath Task 2 Prompt 4: Harden place_mock_order RPC
-- Enforces strict quantity/modifier validation, empty/malformed payload rejection,
-- server-only pricing (zero client price trust), and race-safe idempotency.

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

    -- Server-side pricing only (ignores any client-submitted prices)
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
