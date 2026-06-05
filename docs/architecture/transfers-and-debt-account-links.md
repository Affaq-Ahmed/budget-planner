# Account transfers + debt-payment account links

Status: **Implemented (code)** · DB migration pending `db:push`.

## Context

Two gaps closed:

1. No way to move money **between accounts** (Bank→Cash, Bank→Bank).
2. Debt payments never touched **account balances**, and the Debt transaction
   type never updated a tracked debt.

## Design principle

`getAccountsWithBalance` ([modules/accounts/queries/list.ts](modules/accounts/queries/list.ts))
is the **single source of truth** for balances and now folds three ledgers:

```
opening
  + Σ(income+saving) − Σ(expense+debt)        transactions
  + Σ(transfers in)  − Σ(transfers out)        transfers
  − Σ(i_owe payments) + Σ(owed_to_me repays)   account-linked debt_payments
```

Transfers and debt payments adjust **account balances only** — they never enter
income/expense KPIs, budgets, monthly-summary RPCs, or category breakdowns
(those read `transactions` by `type`, unchanged). Balance-sheet movements, not
budget spending.

## Schema (migration `20260604130000_transfers_and_debt_payment_account.sql`)

- New `public.transfers` (from/to account FKs `on delete set null`,
  `amount_cents > 0`, `occurred_on`, `note`, `client_id`, check
  `from_account_id is distinct from to_account_id`), RLS owner policy,
  `(user_id, occurred_on)` index, **non-partial** unique `(user_id, client_id)`,
  `touch_updated_at` trigger.
- `debt_payments.account_id uuid references accounts(id) on delete set null`.

`lib/supabase/types.ts` was hand-extended to match; run `npm run gen:types`
after `db:push` to regenerate canonically.

## Feature 1 — Transfers

`modules/transfers/`: `transferSchema` (refine: two different accounts),
`createTransfer`/`deleteTransfer` (upsert on `(user_id, client_id)`),
`getRecentTransfers`, `TransferDialog` (two `AccountSelect` + `MoneyInput` +
`DatePicker`), client `index.ts` + server `server.ts`.

UI: Accounts page passes account options + recent transfers + `defaultDate`;
`AccountsView` gets a **Transfer** button (disabled with < 2 accounts) and a
**Recent transfers** list with delete. Online-only.

## Feature 2 — Debt payments ↔ accounts (2-way)

Canonical ledger stays `debt_payments`, now with optional `account_id`. Sign is
derived from `debts.kind`: **i_owe → account −amount**, **owed_to_me → +amount**
— the user never picks direction.

**Entry A — Debts tab:** `AddPaymentDialog` gains an optional `AccountSelect`
labelled by kind ("Paid from account" / "Received into account"); accounts are
threaded `debts page → DebtsView → DebtCard → AddPaymentDialog`. `addDebtPayment`
persists `account_id` and revalidates `/accounts` + `/dashboard` when set.

**Entry B — Transactions screen:** in `TransactionForm`, a new Debt-type
"Apply to a tracked debt" picker (open debts via `getOpenDebtOptions`, threaded
through `app/(app)/layout.tsx → QuickAddProvider`). When a debt is selected, the
form calls `addDebtPayment` instead of `createTransaction` — producing one
`debt_payments` row (no double count), reducing remaining, and adjusting the
chosen account. Online-only; falls back with a message if offline.

### Behavior notes

- A debt payment logged from the Transaction form appears in the **Debts tab**
  and adjusts the **account**, not in the Transactions list (it's a payment).
- Transfers and debt-linked payments are **online-only** (not in the offline
  outbox), keeping the offline write surface narrow (§10.4).

## Verification

1. Apply DB + types: `npm run db:push` then `npm run gen:types`.
2. `npm run typecheck`, `npm run lint`, `npm run build` — green.
3. Runtime (after migration):
   - Transfer Bank→Cash $200 → Bank −200 / Cash +200; dashboard income/expense
     and budgets unchanged; transfer listed; delete reverses.
   - Debts tab: pay an "I owe" debt with an account → remaining drops, account
     −amount; an "owed to me" repayment → account +amount.
   - Transactions → Debt → pick a tracked debt + account → identical result to
     the Debts-tab path; appears on the debt, adjusts the account.

> Until `db:push` runs, `/accounts` will error (the `transfers` table /
> `debt_payments.account_id` don't exist on the remote DB yet).
