revoke all on function public.place_mock_order(text, jsonb) from public, anon;
grant execute on function public.place_mock_order(text, jsonb) to authenticated;

revoke all on function public.consume_ai_quota() from public, anon;
grant execute on function public.consume_ai_quota() to authenticated;
