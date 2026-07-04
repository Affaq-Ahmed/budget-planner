-- Phase A correctness fixes (see docs/decisions/0006-phase-a-correctness.md):
--
-- 1. Category aggregates only count transactions whose type matches the
--    category's type — a mislabeled row (e.g. a debt-type transaction carrying
--    an expense category_id) no longer inflates budget "spent".
-- 2. save_monthly_plan validates every allocation category: owned by the
--    caller, type = 'expense', not archived.
-- 3. Reference-ownership triggers on transactions / transfers / budgets:
--    RLS scopes rows to their owner but does nothing about *foreign keys*,
--    so a crafted request could bind another user's account/category/debt.
--    The triggers run as security invoker, so the ownership subqueries are
--    themselves RLS-filtered: a row you can't see is a row you can't link.
--    They also enforce category.type = transaction.type at the DB layer.
-- 4. Drop the dead debt_payments table (retired by decision 0005; data was
--    backfilled into transactions by migration 20260604140000).

-- ─────────── 1. type-matched category aggregates ───────────

create or replace function public.get_category_breakdown(p_month date, p_type text)
returns table (
  category_id    uuid,
  category_name  text,
  category_color text,
  amount_cents   bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select c.id, c.name, c.color, coalesce(sum(t.amount_cents), 0)
  from public.categories c
  left join public.transactions t
    on t.category_id = c.id
   and t.user_id = c.user_id
   and t.type = c.type
   and t.occurred_on >= date_trunc('month', p_month)::date
   and t.occurred_on <  (date_trunc('month', p_month) + interval '1 month')::date
  where c.user_id = auth.uid()
    and c.type = p_type
    and c.archived = false
  group by c.id, c.name, c.color
  having coalesce(sum(t.amount_cents), 0) > 0
  order by 4 desc;
$$;

create or replace function public.get_budget_status(p_month date)
returns table (
  category_id    uuid,
  category_name  text,
  category_color text,
  budget_cents   bigint,
  spent_cents    bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select c.id, c.name, c.color,
         coalesce(b.amount_cents, 0),
         coalesce(sum(t.amount_cents), 0)
  from public.categories c
  left join public.budgets b
    on b.category_id = c.id
   and b.user_id = c.user_id
   and b.month = date_trunc('month', p_month)::date
  left join public.transactions t
    on t.category_id = c.id
   and t.user_id = c.user_id
   and t.type = 'expense'
   and t.occurred_on >= date_trunc('month', p_month)::date
   and t.occurred_on <  (date_trunc('month', p_month) + interval '1 month')::date
  where c.user_id = auth.uid()
    and c.type = 'expense'
    and c.archived = false
  group by c.id, c.name, c.color, b.amount_cents
  order by c.name;
$$;

create or replace function public.get_category_history(p_category_id uuid, p_months int default 12)
returns table (
  month        date,
  budget_cents bigint,
  spent_cents  bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  with months as (
    select (date_trunc('month', current_date) - (n || ' months')::interval)::date as month
    from generate_series(0, p_months - 1) n
  ),
  cat as (
    select type from public.categories
    where id = p_category_id and user_id = auth.uid()
  )
  select
    m.month,
    coalesce((select amount_cents from public.budgets b
              where b.user_id = auth.uid()
                and b.category_id = p_category_id
                and b.month = m.month), 0),
    coalesce((select sum(amount_cents) from public.transactions t
              where t.user_id = auth.uid()
                and t.category_id = p_category_id
                and t.type = (select type from cat)
                and t.occurred_on >= m.month
                and t.occurred_on <  (m.month + interval '1 month')::date), 0)
  from months m
  order by m.month;
$$;

-- ─────────── 2. save_monthly_plan validates allocations ───────────

create or replace function public.save_monthly_plan(
  p_month        date,
  p_income_cents bigint,
  p_allocations  jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  m   date := date_trunc('month', p_month)::date;
  alloc jsonb;
  bad_count int;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select count(*) into bad_count
  from jsonb_array_elements(coalesce(p_allocations, '[]'::jsonb)) a
  where not exists (
    select 1 from public.categories c
    where c.id = (a->>'categoryId')::uuid
      and c.user_id = uid
      and c.type = 'expense'
      and c.archived = false
  );
  if bad_count > 0 then
    raise exception 'allocations must reference your own active expense categories';
  end if;

  insert into public.monthly_plans (user_id, month, expected_income_cents)
  values (uid, m, p_income_cents)
  on conflict (user_id, month)
  do update set expected_income_cents = excluded.expected_income_cents;

  for alloc in select * from jsonb_array_elements(coalesce(p_allocations, '[]'::jsonb))
  loop
    insert into public.budgets (user_id, category_id, month, amount_cents)
    values (
      uid,
      (alloc->>'categoryId')::uuid,
      m,
      (alloc->>'amountCents')::bigint
    )
    on conflict (user_id, category_id, month)
    do update set amount_cents = excluded.amount_cents;
  end loop;
end;
$$;

-- ─────────── 3. reference-ownership triggers ───────────
-- security invoker (the default): under an authenticated request the
-- subqueries below are RLS-filtered, so "not exists" doubles as an ownership
-- check. Superuser paths (migrations, seeds) bypass RLS but still validate
-- plain row ownership via the user_id predicates.

create or replace function public.validate_transaction_refs() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.category_id is not null then
    if not exists (
      select 1 from public.categories c
      where c.id = new.category_id
        and c.user_id = new.user_id
        and c.type = new.type
    ) then
      raise exception 'category must be your own and match the transaction type';
    end if;
  end if;

  if new.account_id is not null then
    if not exists (
      select 1 from public.accounts a
      where a.id = new.account_id and a.user_id = new.user_id
    ) then
      raise exception 'account must be your own';
    end if;
  end if;

  if new.debt_id is not null then
    if not exists (
      select 1 from public.debts d
      where d.id = new.debt_id and d.user_id = new.user_id
    ) then
      raise exception 'debt must be your own';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists transactions_validate_refs on public.transactions;
create trigger transactions_validate_refs
  before insert or update on public.transactions
  for each row execute function public.validate_transaction_refs();

create or replace function public.validate_transfer_refs() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.from_account_id is not null and not exists (
    select 1 from public.accounts a
    where a.id = new.from_account_id and a.user_id = new.user_id
  ) then
    raise exception 'source account must be your own';
  end if;

  if new.to_account_id is not null and not exists (
    select 1 from public.accounts a
    where a.id = new.to_account_id and a.user_id = new.user_id
  ) then
    raise exception 'destination account must be your own';
  end if;

  return new;
end;
$$;

drop trigger if exists transfers_validate_refs on public.transfers;
create trigger transfers_validate_refs
  before insert or update on public.transfers
  for each row execute function public.validate_transfer_refs();

create or replace function public.validate_budget_refs() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.categories c
    where c.id = new.category_id
      and c.user_id = new.user_id
      and c.type = 'expense'
  ) then
    raise exception 'budgets can only target your own expense categories';
  end if;
  return new;
end;
$$;

drop trigger if exists budgets_validate_refs on public.budgets;
create trigger budgets_validate_refs
  before insert or update on public.budgets
  for each row execute function public.validate_budget_refs();

-- ─────────── 4. drop the retired debt_payments ledger ───────────

drop table if exists public.debt_payments;
