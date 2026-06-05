-- Feature: account-to-account transfers + linking debt payments to accounts.
--
-- Both are balance-sheet movements that affect account balances only; they are
-- intentionally NOT part of income/expense/budget reporting (which reads the
-- transactions table by type). See getAccountsWithBalance for how these ledgers
-- are folded into each account's running balance.

-- ─────────── transfers ───────────
-- A transfer moves money between two of the user's own accounts. It is a
-- dedicated ledger (never an income/expense pair) so it doesn't pollute budgets
-- or analytics.
create table public.transfers (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  from_account_id uuid references public.accounts(id) on delete set null,
  to_account_id   uuid references public.accounts(id) on delete set null,
  amount_cents    bigint not null check (amount_cents > 0),
  occurred_on     date not null,
  note            text,
  client_id       uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint transfers_distinct_accounts
    check (from_account_id is distinct from to_account_id)
);
create index transfers_user_date_idx on public.transfers(user_id, occurred_on desc);
-- Non-partial unique index so the (user_id, client_id) upsert can use it as an
-- ON CONFLICT arbiter (multiple NULL client_ids remain allowed — NULLs are
-- distinct in a unique index).
create unique index transfers_user_client_id_uidx
  on public.transfers(user_id, client_id);

-- ─────────── debt_payments → optional account link ───────────
-- When set, the payment also adjusts that account's balance: an "i_owe" payment
-- debits it (money paid out), an "owed_to_me" repayment credits it (money
-- received). Sign is derived from debts.kind, never chosen by the user.
alter table public.debt_payments
  add column account_id uuid references public.accounts(id) on delete set null;

-- ─────────── RLS ───────────
alter table public.transfers enable row level security;

create policy "transfers_owner" on public.transfers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─────────── updated_at trigger ───────────
drop trigger if exists transfers_touch on public.transfers;
create trigger transfers_touch
  before update on public.transfers
  for each row execute function public.touch_updated_at();
