# 0004 — Transfers and debt-payment account links as balance-only ledgers

Date: 2026-06-04 · Status: Accepted

## Context

Users needed to move money between accounts and to have debt payments reflect in
account balances, without distorting budget/income/expense reporting. The
existing balance formula keys entirely off `transactions.type`, and a
transaction's sign is fixed by its type — so it can't represent an
account-to-account move or an "owed-to-me" inflow cleanly.

## Decisions

1. **Transfers live in a dedicated `transfers` table, not as paired
   transactions.** A transfer adjusts two account balances and is invisible to
   income/expense/budgets. Chosen over paired-transaction modeling, which would
   require excluding the pair from every aggregation (KPIs, budgets, monthly
   summary, category breakdowns) — many touch points, easy to leak.

2. **`getAccountsWithBalance` is the single balance authority**, folding
   transactions + transfers + account-linked debt payments. One place to reason
   about money; new ledgers can't desync analytics because analytics never read
   them.

3. **Debt payments stay the canonical payment ledger; add optional
   `account_id`.** Sign derived from `debts.kind` (i_owe → −, owed_to_me → +), so
   the user never picks a direction and we avoid inventing a non-income inflow
   transaction type.

4. **2-way entry, one row.** The Debt transaction type can link to a tracked
   debt; when it does, the form writes a `debt_payments` row (via
   `addDebtPayment`) instead of a `transactions` row. This keeps a single source
   of truth for "remaining," avoids double-counting in the balance fold, and
   gives the correct sign for both debt kinds. Consequence: such a payment shows
   in the Debts tab + account, not in the Transactions list.

5. **Online-only for both.** Neither goes through the IndexedDB outbox,
   consistent with the deliberately narrow offline write surface (§10.4).

6. **Non-partial unique `(user_id, client_id)` on `transfers`**, reusing the fix
   from decision-era ON CONFLICT bug so upserts have a valid arbiter index.

## Alternatives considered

- **Paired-transaction transfers** — rejected (analytics contamination risk).
- **Debt payment creating a real transaction row** — rejected: double-counts in
  the balance and can't express owed_to_me inflows with a debt-type sign.
- **Debt creation funding** (principal moving an account at create time) — out of
  scope per the user; payments-only for now.

## Consequences

- A migration must be applied (`db:push`) before `/accounts` works; types are
  hand-extended until `gen:types` runs.
- Transfers/debt-linked payments are not visible in the main Transactions
  timeline — a possible future "unified activity" follow-up.
