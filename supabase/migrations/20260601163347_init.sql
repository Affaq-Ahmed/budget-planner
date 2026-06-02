-- Personal Budget PWA — initial schema
-- All amounts stored as bigint cents. RLS enforced on every table.

create extension if not exists pgcrypto;

-- ─────────── profiles ───────────
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text,
  currency     text not null default 'USD',
  locale       text not null default 'en-US',
  timezone     text not null default 'UTC',
  theme        text not null default 'system' check (theme in ('light','dark','system')),
  onboarded_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────── accounts ───────────
create table public.accounts (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  name                  text not null,
  type                  text not null check (type in ('cash','bank','card','wallet','other')),
  opening_balance_cents bigint not null default 0,
  archived              boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index accounts_user_active_idx on public.accounts(user_id) where archived = false;

-- ─────────── categories ───────────
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  type       text not null check (type in ('income','expense','saving','debt')),
  color      text not null default '#6366f1',
  icon       text not null default 'wallet',
  archived   boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name, type)
);
create index categories_user_type_active_idx
  on public.categories(user_id, type) where archived = false;

-- ─────────── budgets ───────────
create table public.budgets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  category_id  uuid not null references public.categories(id) on delete cascade,
  month        date not null,
  amount_cents bigint not null check (amount_cents >= 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, category_id, month),
  check (extract(day from month) = 1)
);
create index budgets_user_month_idx on public.budgets(user_id, month);

-- ─────────── monthly_plans ───────────
create table public.monthly_plans (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  month                 date not null,
  expected_income_cents bigint not null default 0 check (expected_income_cents >= 0),
  note                  text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (user_id, month),
  check (extract(day from month) = 1)
);
create index monthly_plans_user_month_idx on public.monthly_plans(user_id, month);

-- ─────────── transactions ───────────
create table public.transactions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  account_id     uuid references public.accounts(id) on delete set null,
  category_id    uuid references public.categories(id) on delete set null,
  type           text not null check (type in ('income','expense','saving','debt')),
  amount_cents   bigint not null check (amount_cents > 0),
  occurred_on    date not null,
  note           text,
  payment_method text,
  client_id      uuid,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index transactions_user_date_idx on public.transactions(user_id, occurred_on desc);
create index transactions_user_category_idx on public.transactions(user_id, category_id);
create index transactions_user_type_date_idx on public.transactions(user_id, type, occurred_on desc);
create unique index transactions_user_client_id_uidx
  on public.transactions(user_id, client_id) where client_id is not null;

-- ─────────── savings_goals ───────────
create table public.savings_goals (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  name                text not null,
  target_amount_cents bigint not null check (target_amount_cents > 0),
  target_date         date,
  category_id         uuid references public.categories(id) on delete set null,
  archived            boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index savings_goals_user_idx on public.savings_goals(user_id) where archived = false;

-- ─────────── debts ───────────
create table public.debts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  kind            text not null check (kind in ('owed_to_me','i_owe')),
  counterparty    text not null,
  principal_cents bigint not null check (principal_cents > 0),
  due_date        date,
  note            text,
  settled_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index debts_user_kind_idx on public.debts(user_id, kind);

-- ─────────── debt_payments ───────────
create table public.debt_payments (
  id           uuid primary key default gen_random_uuid(),
  debt_id      uuid not null references public.debts(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  paid_on      date not null,
  note         text,
  created_at   timestamptz not null default now()
);
create index debt_payments_debt_idx on public.debt_payments(debt_id);

-- ─────────── updated_at trigger ───────────
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  for t in
    select unnest(array[
      'profiles','accounts','categories','budgets',
      'monthly_plans','transactions','savings_goals','debts'
    ])
  loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format(
      'create trigger %I_touch before update on public.%I
       for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- ─────────── Row-Level Security ───────────
alter table public.profiles      enable row level security;
alter table public.accounts      enable row level security;
alter table public.categories    enable row level security;
alter table public.budgets       enable row level security;
alter table public.monthly_plans enable row level security;
alter table public.transactions  enable row level security;
alter table public.savings_goals enable row level security;
alter table public.debts         enable row level security;
alter table public.debt_payments enable row level security;

create policy "profiles_self" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "accounts_owner" on public.accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "categories_owner" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "budgets_owner" on public.budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "monthly_plans_owner" on public.monthly_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "transactions_owner" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "savings_goals_owner" on public.savings_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "debts_owner" on public.debts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "debt_payments_owner" on public.debt_payments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
