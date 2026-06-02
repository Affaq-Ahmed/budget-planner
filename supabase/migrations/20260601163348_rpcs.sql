-- Personal Budget PWA — analytics RPCs + atomic plan save.
-- All functions run as security invoker so RLS applies.

-- Monthly summary: income, expense, saving, debt for a given month.
create or replace function public.get_monthly_summary(p_month date)
returns table (
  total_income_cents  bigint,
  total_expense_cents bigint,
  total_saving_cents  bigint,
  total_debt_cents    bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    coalesce(sum(amount_cents) filter (where type = 'income'),  0),
    coalesce(sum(amount_cents) filter (where type = 'expense'), 0),
    coalesce(sum(amount_cents) filter (where type = 'saving'),  0),
    coalesce(sum(amount_cents) filter (where type = 'debt'),    0)
  from public.transactions
  where user_id = auth.uid()
    and occurred_on >= date_trunc('month', p_month)::date
    and occurred_on <  (date_trunc('month', p_month) + interval '1 month')::date;
$$;

-- Category breakdown for charts (pie).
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
   and t.occurred_on >= date_trunc('month', p_month)::date
   and t.occurred_on <  (date_trunc('month', p_month) + interval '1 month')::date
  where c.user_id = auth.uid()
    and c.type = p_type
    and c.archived = false
  group by c.id, c.name, c.color
  having coalesce(sum(t.amount_cents), 0) > 0
  order by 4 desc;
$$;

-- Budget vs actual for current month.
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
   and t.occurred_on >= date_trunc('month', p_month)::date
   and t.occurred_on <  (date_trunc('month', p_month) + interval '1 month')::date
  where c.user_id = auth.uid()
    and c.type = 'expense'
    and c.archived = false
  group by c.id, c.name, c.color, b.amount_cents
  order by c.name;
$$;

-- Daily spending trend (for line/bar chart).
create or replace function public.get_daily_spend(p_from date, p_to date)
returns table (day date, amount_cents bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select occurred_on, sum(amount_cents)
  from public.transactions
  where user_id = auth.uid()
    and type = 'expense'
    and occurred_on between p_from and p_to
  group by occurred_on
  order by occurred_on;
$$;

-- Per-category history: 12-month budget vs spent.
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
                and t.occurred_on >= m.month
                and t.occurred_on <  (m.month + interval '1 month')::date), 0)
  from months m
  order by m.month;
$$;

-- Month-range summary (history archive).
create or replace function public.get_month_summary_range(p_from date, p_to date)
returns table (
  month                 date,
  expected_income_cents bigint,
  income_cents          bigint,
  expense_cents         bigint,
  explicit_saving_cents bigint,
  total_budget_cents    bigint,
  underspend_cents      bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  with months as (
    select generate_series(
      date_trunc('month', p_from)::date,
      date_trunc('month', p_to)::date,
      interval '1 month'
    )::date as month
  ),
  txn as (
    select date_trunc('month', occurred_on)::date as m,
      coalesce(sum(amount_cents) filter (where type='income'),  0) as income,
      coalesce(sum(amount_cents) filter (where type='expense'), 0) as expense,
      coalesce(sum(amount_cents) filter (where type='saving'),  0) as saving
    from public.transactions
    where user_id = auth.uid()
      and occurred_on >= p_from
      and occurred_on <= p_to
    group by 1
  ),
  bud as (
    select month as m, sum(amount_cents) as total
    from public.budgets where user_id = auth.uid()
    group by month
  ),
  plan as (
    select month as m, expected_income_cents as expected
    from public.monthly_plans where user_id = auth.uid()
  )
  select
    months.month,
    coalesce(plan.expected, 0),
    coalesce(txn.income,    0),
    coalesce(txn.expense,   0),
    coalesce(txn.saving,    0),
    coalesce(bud.total,     0),
    greatest(coalesce(bud.total, 0) - coalesce(txn.expense, 0), 0)
  from months
  left join txn  on txn.m  = months.month
  left join bud  on bud.m  = months.month
  left join plan on plan.m = months.month
  order by months.month;
$$;

-- Atomic plan save: upsert monthly_plan + all category budgets in one transaction.
-- p_allocations shape: [{ "categoryId": "<uuid>", "amountCents": "<bigint as string>" }]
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
begin
  if uid is null then
    raise exception 'not authenticated';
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
