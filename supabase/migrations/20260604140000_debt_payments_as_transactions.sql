-- Debt payments become real transactions.
--
-- Previously a payment lived in `debt_payments` and only affected account
-- balances via a fold. Users want a payment to BE a transaction — visible in
-- the transactions list and counted in monthly/dashboard/analytics totals — and
-- want existing payments backfilled too.
--
-- Model: a payment is a transaction linked to its debt via transactions.debt_id.
-- Type/sign is derived from the debt's kind:
--   i_owe      → 'debt'   (money out,  −account, counts in total_debt)
--   owed_to_me → 'income' (money in,   +account, counts in income)
-- Debt "remaining" is now computed from debt-linked transactions; the old
-- `debt_payments` fold is dropped in getAccountsWithBalance. The debt_payments
-- table is left intact but unused (a later migration can drop it).

alter table public.transactions
  add column debt_id uuid references public.debts(id) on delete cascade;

create index transactions_debt_idx
  on public.transactions(debt_id) where debt_id is not null;

-- Backfill existing payments as transactions. Idempotent-ish guard so a repeat
-- run doesn't duplicate.
insert into public.transactions
  (user_id, account_id, amount_cents, occurred_on, note, type, debt_id, created_at)
select
  dp.user_id,
  dp.account_id,
  dp.amount_cents,
  dp.paid_on,
  coalesce(
    dp.note,
    case when d.kind = 'i_owe'
      then 'Debt payment: ' || d.counterparty
      else 'Debt repayment: ' || d.counterparty
    end
  ),
  case when d.kind = 'i_owe' then 'debt' else 'income' end,
  dp.debt_id,
  dp.created_at
from public.debt_payments dp
join public.debts d on d.id = dp.debt_id
where not exists (
  select 1 from public.transactions t
  where t.debt_id = dp.debt_id
    and t.occurred_on = dp.paid_on
    and t.amount_cents = dp.amount_cents
);
