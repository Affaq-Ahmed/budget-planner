-- Atomic onboarding: update profile + seed starter categories + create first account.
-- Idempotent: re-runs are safe; sets onboarded_at on success.

create or replace function public.complete_onboarding(
  p_full_name  text,
  p_currency   text,
  p_locale     text,
  p_timezone   text,
  p_categories jsonb,   -- [{ "name": "...", "type": "income|expense|saving|debt", "color": "#...", "icon": "wallet" }]
  p_account    jsonb    -- { "name": "...", "type": "cash|bank|card|wallet|other", "openingBalanceCents": "0" }
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  cat jsonb;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  update public.profiles
     set full_name    = coalesce(nullif(trim(p_full_name), ''), full_name),
         currency     = coalesce(nullif(trim(p_currency),  ''), currency),
         locale       = coalesce(nullif(trim(p_locale),    ''), locale),
         timezone     = coalesce(nullif(trim(p_timezone),  ''), timezone),
         onboarded_at = now()
   where id = uid;

  if not found then
    raise exception 'profile row missing for user %', uid;
  end if;

  for cat in select * from jsonb_array_elements(coalesce(p_categories, '[]'::jsonb))
  loop
    insert into public.categories (user_id, name, type, color, icon)
    values (
      uid,
      cat->>'name',
      cat->>'type',
      coalesce(cat->>'color', '#6366f1'),
      coalesce(cat->>'icon', 'wallet')
    )
    on conflict (user_id, name, type) do nothing;
  end loop;

  if p_account is not null and p_account ? 'name' then
    insert into public.accounts (user_id, name, type, opening_balance_cents)
    values (
      uid,
      p_account->>'name',
      coalesce(p_account->>'type', 'cash'),
      coalesce((p_account->>'openingBalanceCents')::bigint, 0)
    );
  end if;
end;
$$;
