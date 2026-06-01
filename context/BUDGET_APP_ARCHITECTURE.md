# Personal Budget PWA — Architecture & Build Spec

A production-ready architecture document for a Next.js + Supabase personal budget management PWA. This document is the single source of truth for Claude Code to build the app end-to-end without ambiguity.

---

## 1. Overview

A modular, mobile-first Progressive Web App for tracking income, expenses, savings, debts, and budgets — with offline support, smart projections, and a fintech-grade UI.

**Primary goals**

- Frictionless transaction entry (≤ 3 taps to log a transaction).
- Honest, actionable monthly view (budget vs actual, projection, alerts).
- Works offline — sync on reconnect.
- One codebase, one deploy target (Vercel + Supabase).

---

## 2. Issues Found in the Original Spec — and How They're Resolved

| #   | Issue in original spec                                                                                                                                         | Resolution in this doc                                                                                                                                                                                                             |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1   | Prisma + PostgreSQL declared, but you want Supabase. Double ORM layer adds friction.                                                                           | Drop Prisma. Use **Supabase JS client + generated TypeScript types** (`supabase gen types`). Single layer, RLS-based isolation.                                                                                                    |
| 2   | "Simple auth or mock login" is not production-ready.                                                                                                           | Use **Supabase Auth** (email/password + magic link). Real sessions, real isolation.                                                                                                                                                |
| 3   | "React Query OR Server Actions" — ambiguous.                                                                                                                   | Clear convention: **Server Components** for reads, **Server Actions** for writes, **TanStack Query** only for client-side reactive needs (offline queue, optimistic updates, live charts).                                         |
| 4   | "User-specific data isolation" not detailed.                                                                                                                   | Enforced by **Postgres Row-Level Security (RLS)** on every table — security at the DB layer, not the app layer.                                                                                                                    |
| 5   | "Payment method" listed as a transaction field but never modeled.                                                                                              | Introduce an **`accounts`** table (cash, bank, card, wallet) — the canonical fintech pattern. `payment_method` becomes a typed link.                                                                                               |
| 6   | Money stored as float/decimal will silently corrupt totals.                                                                                                    | All amounts stored as **`bigint` cents** (integer). Formatted at the edge.                                                                                                                                                         |
| 7   | No currency / locale / timezone handling.                                                                                                                      | Stored on `profiles`. All dates are user-timezone-aware; all amounts formatted using `Intl.NumberFormat` + user currency.                                                                                                          |
| 8   | Debts modeled vaguely ("borrowed/lent").                                                                                                                       | Two-sided model: `debts.kind = 'owed_to_me'                                                                                                                                                                                        | 'i_owe'`, with a separate `debt_payments` table so balances are computed, not stored stale. |
| 9   | Savings ambiguous — is it a transaction type or a goal?                                                                                                        | Both, separated: **savings transactions** (a `transactions.type = 'saving'` row) AND **savings goals** (a `savings_goals` table with target + progress).                                                                           |
| 10  | No recurring transactions, no search, no export — common gaps.                                                                                                 | Recurring transactions modeled (optional MVP+1 phase). Global search and CSV export included.                                                                                                                                      |
| 11  | "Budget alerts UI only" without thresholds.                                                                                                                    | Defined: green < 75%, amber 75–100%, red > 100%. Toast on threshold crossing.                                                                                                                                                      |
| 12  | `/modules` at root vs Next.js App Router conventions — unclear boundary.                                                                                       | Resolved: `/app` holds **routes only** (thin pages). `/modules/<feature>` holds **business logic** (components, server actions, schemas, hooks).                                                                                   |
| 13  | PWA offline sync not specified — what happens to pending writes?                                                                                               | Defined: IndexedDB **outbox queue**, idempotency via client-generated UUIDs, flush on `online` event, last-write-wins.                                                                                                             |
| 14  | No onboarding flow — new users land in an empty app.                                                                                                           | First-run wizard: pick currency → seed starter categories → add first account → done.                                                                                                                                              |
| 15  | No empty/loading/error states.                                                                                                                                 | Each route specifies all three states explicitly.                                                                                                                                                                                  |
| 16  | Charts library unspecified.                                                                                                                                    | **Recharts** (works well with shadcn, SSR-friendly).                                                                                                                                                                               |
| 17  | "Modular architecture" stated but not enforced.                                                                                                                | Module barrel files (`index.ts`) + ESLint rule: routes import only from `@/modules/<feature>` — never reach into module internals.                                                                                                 |
| 18  | "Savings in each category" was modeled only as explicit `type='saving'` transactions — missing the envelope/underspend definition the user actually thinks in. | Define **two savings metrics** that coexist: _explicit savings_ (sum of saving transactions) and _implicit savings / underspend_ (`budget − actual`, per category). Both surfaced together everywhere savings are shown. See §4.6. |
| 19  | "Projections for savings in each category" — only a single global projection existed on the dashboard.                                                         | **Per-category projection** on the budgets page and on the category detail page: projected spend at month-end, projected underspend, days remaining.                                                                               |
| 20  | "Detailed views, detailed categories" — categories had only a grid + edit dialog, no drill-down.                                                               | New **`/categories/[id]`** route: 12-month trend chart, recent transactions, lifetime totals, current-month projection.                                                                                                            |
| 21  | "Keep monthly history" — history was implicit (rows are dated), not a navigable feature.                                                                       | New **`/history`** route: archive of past months, click a month to see a read-only frozen snapshot of dashboard + budgets.                                                                                                         |
| 22  | "She decides the budget in accordance with the pay" — no income-first allocation flow.                                                                         | New **`monthly_plans`** table (expected income per month) and **`/budgets/setup`** wizard: enter expected pay → allocate to categories → see unallocated remainder live.                                                           |

---

## 3. Finalized Tech Stack

| Layer               | Choice                                                            | Why                                           |
| ------------------- | ----------------------------------------------------------------- | --------------------------------------------- |
| Framework           | **Next.js 15 (App Router)**                                       | Server components + actions, RSC streaming    |
| Language            | **TypeScript (strict)**                                           | Type safety end-to-end via generated DB types |
| Styling             | **Tailwind CSS v3**                                               | Fast, predictable; shadcn-compatible          |
| UI kit              | **shadcn/ui** + Radix primitives                                  | Owned components, accessible, themable        |
| Icons               | **lucide-react**                                                  | Pairs with shadcn                             |
| Charts              | **Recharts**                                                      | Composable, SSR-safe                          |
| DB / Auth / Storage | **Supabase** (Postgres + Auth + RLS)                              | One backend, real-time ready                  |
| Server-side client  | `@supabase/ssr`                                                   | Cookie-based sessions for RSC                 |
| Validation          | **Zod**                                                           | Shared schemas client + server                |
| Forms               | **react-hook-form + @hookform/resolvers/zod**                     | Standard, ergonomic                           |
| Client state        | **TanStack Query v5** (selectively) + **Zustand** (UI shell only) | RSC handles most state                        |
| Dates               | **date-fns** + `date-fns-tz`                                      | Tree-shakeable, timezone-aware                |
| PWA                 | **@ducanh2912/next-pwa**                                          | Maintained `next-pwa` fork, Workbox-based     |
| Offline store       | **idb** (IndexedDB wrapper)                                       | For outbox queue                              |
| Theming             | **next-themes**                                                   | Dark / light / system                         |
| Lint / format       | **ESLint + Prettier**                                             | Standard                                      |
| Testing             | **Vitest** (unit) + **Playwright** (one smoke e2e)                | Lean but real                                 |
| Deploy              | **Vercel** + **Supabase**                                         | Zero-config                                   |

---

## 4. Core Design Decisions

### 4.1 Money

- Stored as `bigint` in **minor units (cents)**.
- Helper: `lib/money.ts` — `toCents(decimalString) | fromCents(int, currency, locale)`.
- Never use `number` arithmetic on user totals — use `BigInt` in aggregations server-side.

### 4.2 Currency

- Single currency per user (set during onboarding, editable in settings).
- Stored on `profiles.currency` as ISO 4217 (`USD`, `EUR`, `PKR`, ...).
- All amounts in the DB are in this currency; no per-row currency field for MVP.

### 4.3 Dates & Timezones

- `transactions.occurred_on` is a `date` (no time component, no TZ ambiguity).
- `created_at` / `updated_at` are `timestamptz`.
- Client uses `profiles.timezone` to compute "this month", "today", etc.
- Helper: `lib/dates.ts` — `monthRange(date, tz) → { start, end }`.

### 4.4 IDs

- All primary keys are **UUID v4**, client-generatable (`crypto.randomUUID()`).
- This is what makes offline-first work: the client knows the ID before the server confirms.

### 4.5 Data isolation

- **No** `where user_id = ?` in app code (except as a defensive guard).
- RLS enforces it on every read/write. App code that forgets the filter is still safe.

### 4.6 Two definitions of "savings" (important)

The app surfaces **both** savings figures, always together, never as one number:

- **Explicit savings** — sum of transactions with `type = 'saving'` in the period. The user _intentionally_ moved money to savings.
- **Implicit savings (underspend)** — for each expense category in a month: `max(budget_cents − actual_spent_cents, 0)`. Money budgeted but not spent.

**Total monthly savings = explicit + underspend.** Components label each piece distinctly (don't merge them into one anonymous number) — the user needs to know which behaviour produced which result.

### 4.7 Monthly plan = expected income + allocations

A "plan" for a month is the combination of:

- `monthly_plans.expected_income_cents` — what the user expects to earn this month.
- `budgets.amount_cents` for each category in that month — how they want to allocate it.

`unallocated = expected_income − Σ(budgets for that month)`. Shown live during the budget setup wizard. Can be negative (over-allocated) — surfaced in red, allowed but warned.

---

## 5. Project Structure

```
budget-pwa/
├── app/                                   # ROUTES ONLY — thin
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   └── callback/route.ts              # OAuth/magic link callback
│   ├── (app)/                             # protected layout
│   │   ├── layout.tsx                     # sidebar + topbar + auth guard
│   │   ├── dashboard/page.tsx
│   │   ├── transactions/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── categories/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx                # category detail (trend, history, projection)
│   │   ├── budgets/
│   │   │   ├── page.tsx
│   │   │   └── setup/page.tsx               # income-first allocation wizard
│   │   ├── analytics/page.tsx
│   │   ├── history/
│   │   │   ├── page.tsx                     # months archive
│   │   │   └── [month]/page.tsx             # frozen snapshot for a month (YYYY-MM)
│   │   ├── savings/page.tsx
│   │   ├── debts/page.tsx
│   │   ├── accounts/page.tsx
│   │   └── settings/page.tsx
│   ├── onboarding/page.tsx
│   ├── offline/page.tsx                   # shown by SW when offline + cache miss
│   ├── manifest.ts                        # PWA manifest
│   ├── icon.tsx / apple-icon.tsx
│   ├── layout.tsx                         # root: providers, fonts, metadata
│   ├── globals.css
│   └── not-found.tsx
│
├── modules/                               # FEATURE CODE
│   ├── auth/
│   │   ├── components/  (LoginForm, SignupForm, AuthGuard)
│   │   ├── actions/     (signIn, signUp, signOut, requestMagicLink)
│   │   ├── schemas/     (loginSchema, signupSchema)
│   │   ├── hooks/       (useSession)
│   │   └── index.ts     # barrel
│   ├── transactions/
│   │   ├── components/  (TransactionForm, TransactionList, TransactionRow,
│   │   │                 QuickAddSheet, FilterBar, EmptyState)
│   │   ├── actions/     (createTransaction, updateTransaction, deleteTransaction)
│   │   ├── queries/     (getTransactions, getTransactionById)  # server-side
│   │   ├── schemas/     (transactionSchema, filterSchema)
│   │   ├── hooks/       (useTransactionsQuery — client only, optimistic)
│   │   └── index.ts
│   ├── categories/
│   ├── budgets/
│   ├── analytics/
│   │   ├── components/  (MonthlySummaryCards, CategoryPieChart,
│   │   │                 SpendingTrendChart, BudgetVsActualBar, ProjectionCard)
│   │   ├── queries/     (getMonthlySummary, getCategoryBreakdown,
│   │   │                 getBudgetStatus, getSpendingTrend, getProjection)
│   │   └── index.ts
│   ├── savings/
│   ├── debts/
│   ├── accounts/
│   └── profile/
│
├── components/                            # SHARED, app-agnostic
│   ├── ui/                                # shadcn primitives (button, dialog,...)
│   ├── layout/  (Sidebar, Topbar, MobileTabBar, PageHeader)
│   ├── charts/  (ChartContainer wrapper, palette)
│   ├── feedback/ (LoadingSkeleton, EmptyState, ErrorState, OfflineBanner)
│   ├── forms/   (MoneyInput, DatePicker, CategorySelect, AccountSelect, IconPicker, ColorPicker)
│   └── command/ (CommandMenu — global ⌘K search)
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts        # browser client
│   │   ├── server.ts        # RSC / route handler / server action client
│   │   ├── middleware.ts    # session refresh in middleware
│   │   └── types.ts         # generated by `supabase gen types typescript`
│   ├── money.ts
│   ├── dates.ts
│   ├── format.ts            # currency, number, percent formatters
│   ├── offline/
│   │   ├── outbox.ts        # IndexedDB queue
│   │   ├── sync.ts          # flush logic
│   │   └── network.ts       # online/offline hook
│   ├── analytics/
│   │   └── projections.ts   # linear projection math
│   ├── constants.ts         # category icon set, color palette, currency list
│   └── utils.ts             # cn(), invariant(), etc.
│
├── hooks/                                 # SHARED
│   ├── use-online.ts
│   ├── use-toast.ts
│   └── use-media-query.ts
│
├── types/
│   ├── db.ts                # re-exports + helper types from lib/supabase/types
│   └── domain.ts            # business types (Money, MonthKey, TransactionType)
│
├── supabase/
│   ├── migrations/          # SQL migrations (timestamped)
│   ├── seed.sql             # dev seed data
│   └── functions/           # Edge Functions (optional: recurring expander)
│
├── public/
│   ├── icons/               # PWA icons (192, 512, maskable)
│   └── screenshots/         # PWA store screenshots
│
├── middleware.ts            # auth session refresh + protected route guard
├── next.config.mjs          # wraps with next-pwa
├── tailwind.config.ts
├── components.json          # shadcn config
├── .env.local.example
├── package.json
└── README.md
```

### Module convention (strict)

Each module is a **closed unit**:

- Exports only via `index.ts`.
- Routes (`/app/**`) may import only the module barrel: `import { TransactionForm } from "@/modules/transactions"`.
- One module may import from another module's barrel — never its internals.
- Shared, cross-feature UI lives in `/components`, not in a module.

Add an ESLint `no-restricted-imports` rule to enforce this.

---

## 6. Database Schema (Supabase / Postgres)

All tables live in the `public` schema. Every table has RLS enabled. All amounts are `bigint` cents.

```sql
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

-- Auto-create profile row on signup
create function public.handle_new_user() returns trigger
  language plpgsql security definer as $$
  begin
    insert into public.profiles (id, full_name)
    values (new.id, new.raw_user_meta_data->>'full_name');
    return new;
  end; $$;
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
create index on public.accounts(user_id) where archived = false;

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
create index on public.categories(user_id, type) where archived = false;

-- ─────────── budgets (monthly, per category) ───────────
create table public.budgets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  category_id  uuid not null references public.categories(id) on delete cascade,
  month        date not null,                                    -- always YYYY-MM-01
  amount_cents bigint not null check (amount_cents >= 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, category_id, month),
  check (extract(day from month) = 1)
);
create index on public.budgets(user_id, month);

-- ─────────── monthly_plans (expected income per month) ───────────
create table public.monthly_plans (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  month                 date not null,                              -- always YYYY-MM-01
  expected_income_cents bigint not null default 0 check (expected_income_cents >= 0),
  note                  text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (user_id, month),
  check (extract(day from month) = 1)
);
create index on public.monthly_plans(user_id, month);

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
  payment_method text,                                            -- free text fallback
  client_id      uuid,                                            -- for offline idempotency
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index on public.transactions(user_id, occurred_on desc);
create index on public.transactions(user_id, category_id);
create index on public.transactions(user_id, type, occurred_on desc);
create unique index on public.transactions(user_id, client_id) where client_id is not null;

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

-- ─────────── debts & debt_payments ───────────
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

create table public.debt_payments (
  id           uuid primary key default gen_random_uuid(),
  debt_id      uuid not null references public.debts(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  paid_on      date not null,
  note         text,
  created_at   timestamptz not null default now()
);
create index on public.debt_payments(debt_id);

-- ─────────── updated_at trigger ───────────
create function public.touch_updated_at() returns trigger
  language plpgsql as $$
  begin new.updated_at = now(); return new; end; $$;

-- Apply to all mutable tables
do $$ declare t text;
begin
  for t in select unnest(array['profiles','accounts','categories','budgets',
                               'monthly_plans','transactions','savings_goals','debts']) loop
    execute format(
      'create trigger %I_touch before update on public.%I
       for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;
```

### 6.1 RLS — one policy pattern, applied to all tables

```sql
alter table public.profiles      enable row level security;
alter table public.accounts      enable row level security;
alter table public.categories    enable row level security;
alter table public.budgets       enable row level security;
alter table public.monthly_plans enable row level security;
alter table public.transactions  enable row level security;
alter table public.savings_goals enable row level security;
alter table public.debts         enable row level security;
alter table public.debt_payments enable row level security;

-- profiles use id = auth.uid()
create policy "profiles_self" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- all other tables use user_id = auth.uid()
-- repeat block for each table, e.g.:
create policy "accounts_owner" on public.accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- ... (same for categories, budgets, monthly_plans, transactions, savings_goals, debts, debt_payments)
```

### 6.2 Analytics RPCs (server-side aggregations)

These return precomputed shapes the UI consumes directly. All are `security invoker` so RLS applies.

```sql
-- Monthly summary: income, expense, saving, debt for a given month
create function public.get_monthly_summary(p_month date)
returns table (
  total_income_cents  bigint,
  total_expense_cents bigint,
  total_saving_cents  bigint,
  total_debt_cents    bigint
) language sql stable as $$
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

-- Category breakdown for charts (pie)
create function public.get_category_breakdown(p_month date, p_type text)
returns table (
  category_id    uuid,
  category_name  text,
  category_color text,
  amount_cents   bigint
) language sql stable as $$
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

-- Budget vs actual for current month
create function public.get_budget_status(p_month date)
returns table (
  category_id    uuid,
  category_name  text,
  category_color text,
  budget_cents   bigint,
  spent_cents    bigint
) language sql stable as $$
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

-- Daily spending trend (for line/bar chart)
create function public.get_daily_spend(p_from date, p_to date)
returns table (day date, amount_cents bigint)
language sql stable as $$
  select occurred_on, sum(amount_cents)
  from public.transactions
  where user_id = auth.uid()
    and type = 'expense'
    and occurred_on between p_from and p_to
  group by occurred_on
  order by occurred_on;
$$;

-- Per-category history (last N months): budget vs actual per month.
-- Drives the trend chart on the category detail page (§8.4b).
create function public.get_category_history(p_category_id uuid, p_months int default 12)
returns table (
  month        date,
  budget_cents bigint,
  spent_cents  bigint
) language sql stable as $$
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

-- Month-range summary (history archive). One row per month.
-- underspend_cents = max(total_budget − total_expense, 0)  → the implicit savings figure.
create function public.get_month_summary_range(p_from date, p_to date)
returns table (
  month                    date,
  expected_income_cents    bigint,
  income_cents             bigint,
  expense_cents            bigint,
  explicit_saving_cents    bigint,
  total_budget_cents       bigint,
  underspend_cents         bigint
) language sql stable as $$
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
```

> **Projection math is computed in app code**, not in the DB. Given a row from `get_budget_status` and today's date in the user's timezone:
> `projected_spend = round(spent_cents * days_in_month / days_elapsed)`
> `projected_underspend = max(budget_cents − projected_spend, 0)`
> Implemented in `lib/analytics/projections.ts` so it's reused on the dashboard, budgets page, and category detail.

---

## 7. Authentication Flow

**Provider:** Supabase Auth — email/password + magic link.

```
┌────────────┐   POST /login    ┌──────────────┐
│  /login    │ ───────────────→ │ signIn()     │ ── server action (Server Action)
└────────────┘                  └──────┬───────┘
                                       │  sets sb-* cookies via @supabase/ssr
                                       ▼
                              redirect → /onboarding | /dashboard
```

- `middleware.ts` refreshes the Supabase session on every request and:
  - redirects unauth users away from `(app)/*` to `/login`,
  - redirects authed users away from `(auth)/*` to `/dashboard`,
  - redirects authed-but-not-onboarded users to `/onboarding`.

Sign-out: server action `signOut()` → `supabase.auth.signOut()` → redirect `/login`.

---

## 8. Module Specifications

Each section below is a complete contract for a feature.

### 8.1 Onboarding

**Route:** `/onboarding`
**Trigger:** `profiles.onboarded_at is null`
**Steps (single page, multi-step wizard):**

1. Welcome + name.
2. Pick currency (searchable combobox) + locale + timezone (autodetected, editable).
3. Seed starter categories (default checked): Salary, Food, Rent, Transport, Utilities, Entertainment, Health, Savings.
4. Add first account (name + type).
5. Done → set `onboarded_at = now()` → redirect `/dashboard`.

**Server action:** `completeOnboarding(input)` does everything in one transaction.

### 8.2 Dashboard

**Route:** `/dashboard`
**Server-loaded data (parallel):**

- `getMonthlySummary(thisMonth)`
- `getMonthlyPlan(thisMonth)` — `monthly_plans` row + sum of `budgets` for the month
- `getBudgetStatus(thisMonth)` — all expense categories with budget + spent
- Last 5 transactions

**Layout (top → bottom):**

1. **Greeting** (`Good morning, {name}`) + month switcher (defaults to current).
2. **Plan card** — shown only if a `monthly_plan` exists for the month:
   - Expected income | Allocated total | Unallocated (green ≥ 0, red < 0)
   - Small progress bar comparing actual income to expected, and actual expense to allocated total.
   - Link "Edit plan" → `/budgets/setup?month=YYYY-MM`.
   - If no plan exists for the current month: a single CTA card "Set up this month's plan" → `/budgets/setup`.
3. **KPI row** — three cards: Income | Expenses | Net.
4. **Savings card** — wide card showing both figures side-by-side:
   - Explicit savings (from `type='saving'` transactions)
   - Underspend savings (Σ `max(budget − spent, 0)` across expense categories)
   - Total savings = sum of the two, displayed prominently with a small split bar visualizing the mix.
5. **Projection strip** — three short stats (computed in `lib/analytics/projections.ts`):
   - Projected month-end spend
   - Projected total savings
   - Days remaining in month
6. **Budget rail** — horizontal scroll of category progress bars (color-coded). Each bar shows: spent solid + projected-spend lighter overlay. Tapping a bar navigates to `/categories/[id]`.
7. **Recent transactions** (5 rows + "View all").
8. **Quick-add FAB** (mobile) / button (desktop) → opens `QuickAddSheet`.

**States:** loading skeleton (cards + bars); empty state: "Add your first transaction" CTA → opens QuickAddSheet directly. If `monthly_plan` missing for current month → "Plan card" becomes the setup CTA described above.

### 8.3 Transactions

**Routes:**

- `/transactions` — list + filters
- `/transactions/[id]` — edit (modal on desktop, full page on mobile)

**List page:**

- Header: month switcher + `+ New` button.
- **Filter bar** (collapsible on mobile): type (multi-select chips), category, account, date range, search.
- **Grouped list** by date (today / yesterday / date). Each row: icon (category color), name, account, note (single line), amount (colored).
- **Swipe actions** on mobile: left→edit, right→delete (with undo toast).
- Pagination: infinite scroll (TanStack Query `useInfiniteQuery`).

**Form fields:**

- Amount (large input, numeric keypad on mobile)
- Type (segmented control: Income / Expense / Saving / Debt)
- Category (select, filtered by type)
- Account (select)
- Date (defaults to today)
- Note (optional)

**Server actions:** `createTransaction`, `updateTransaction`, `deleteTransaction`.
All accept and return Zod-validated shapes. All issue `revalidatePath('/transactions')` and `revalidatePath('/dashboard')`.

**Offline behavior:** see §10.

### 8.4 Categories

**Route:** `/categories`

- Tabs: Income / Expense / Saving / Debt.
- Each tab shows a grid of category cards (icon + name + this-month budget if set). Tapping a card navigates to the detail page.
- Pencil icon on each card → edit dialog (name, icon, color, monthly budget).
- "+ New category" opens same dialog.
- Archive instead of delete if any transactions reference it (UI explains why).

#### 8.4b Category Detail

**Route:** `/categories/[id]`
**Server-loaded data:**

- The category row.
- `get_category_history(id, 12)` — 12-month budget vs spent.
- Last 20 transactions in this category (paginated).
- This month's `get_budget_status` row for this category (for projection).

**Layout:**

1. **Header** — icon + name + type badge + edit / archive actions.
2. **This month card** — spent / budget progress bar, projected spend, projected underspend (computed via `lib/analytics/projections.ts`).
3. **Trend chart** — 12-month bar chart: budget bar + spent bar per month (Recharts grouped bar).
4. **Stats row** — Lifetime total, average per month, largest single transaction, months over budget (count).
5. **Recent transactions** in this category — paginated list.

**Empty state:** if no transactions yet — "No activity in this category yet" + "Add transaction" CTA.

### 8.5 Budgets & Monthly Plan

**Routes:**

- `/budgets` — monthly view
- `/budgets/setup` — income-first allocation wizard

**`/budgets` layout:**

- Month switcher header.
- **Plan card** (top) — shown if a `monthly_plan` exists for the month:
  - Expected income | Allocated total | Unallocated (live colored)
  - "Edit plan" → `/budgets/setup?month=YYYY-MM`
  - If no plan for this month: a prominent "Plan this month" CTA card.
- **Category list** — every expense category with:
  - Progress bar (spent / budget), threshold-colored (§4 — green < 75%, amber 75–100%, red > 100%).
  - Lighter overlay showing **projected spend** at month-end.
  - Label: "Projected underspend: {amount}" (green) or "Projected over: {amount}" (red).
  - Inline editable budget amount (click to edit; writes to `budgets` table).
- **Bottom card** — totals row: total budgeted vs total income vs total expense.

**`/budgets/setup` — the wizard (the feature she asked for):**

A focused 3-step flow, accepts `?month=YYYY-MM` (defaults to current month):

1. **Expected income**
   - Single large amount input.
   - Default value = last month's actual income (helpful prefill, editable).
   - "Skip — I don't want to set a target" allowed (writes `expected_income_cents = 0`).

2. **Allocate**
   - List of expense categories with an amount input each.
   - Default values = last month's budgets for the same categories (or 0).
   - Live running totals at the top: `Allocated / Expected → Unallocated: {x}` (color-coded).
   - "Auto-balance" helper: distributes the unallocated remainder proportionally across categories with non-zero budgets (one click).
   - "Copy last month" button.

3. **Review**
   - Plan summary (income, allocations table, unallocated).
   - "Confirm" → server action `saveMonthlyPlan(input)` writes the `monthly_plans` row and upserts all `budgets` rows in **one transaction** (RPC: `save_monthly_plan(p_month, p_income, p_allocations jsonb)`).

**Server action contract:**

```ts
saveMonthlyPlan({
  month: 'YYYY-MM-01',
  expectedIncomeCents: bigint,
  allocations: { categoryId: uuid, amountCents: bigint }[]
})
```

All-or-nothing — wrapped in a Postgres function for atomicity.

### 8.6 Analytics

**Route:** `/analytics`

- View switcher: Daily (last 30d) / Weekly (last 12w) / Monthly (last 12mo).
- Charts:
  - **Spending trend** (bar chart, `get_daily_spend` aggregated client-side for week/month views).
  - **Category pie** (this period's expense by category).
  - **Budget vs actual** (horizontal bar, only on Monthly view).
  - **Savings composition** (stacked bar: explicit + underspend) per month, on Monthly view only.
- Insights panel (text-only, computed):
  - "Top spending category: {name} ({%})"
  - "Largest single expense: {amount} on {date}"
  - "Total saving rate: {(explicit + underspend) / income}%" — uses the **combined** savings figure (§4.6).
  - "Best underspend this month: {category} — saved {amount}"
  - "Most consistent category: {name}" (lowest variance across the period)

### 8.7 Savings

**Route:** `/savings`

- **Summary card**: total saved this month, all-time.
- **Goals list**: each goal as a card with progress bar (current saved toward goal / target), target date, days remaining. Goal "current" is the sum of `type='saving'` transactions in its linked category.
- "+ New goal" dialog.
- Mark goal complete → archives.

### 8.8 Debts

**Route:** `/debts`

- Two tabs: **I owe** / **Owed to me**.
- Each debt card: counterparty, principal, remaining (principal − Σ payments), due date, status badge.
- Actions: Add payment (dialog), Mark settled, Edit, Delete.
- Remaining is **computed**, never stored.

### 8.9 Accounts

**Route:** `/accounts`

- List of accounts with **computed current balance** = `opening_balance + Σ(income+saving-returns) − Σ(expenses+debt-payouts)` filtered by account.
- Add / edit / archive.

### 8.10 Settings

**Route:** `/settings`
Sections:

- Profile (name, email — read-only, change password)
- Preferences (currency, locale, timezone, theme)
- Data (export CSV, delete account)
- About (version, install PWA button)

### 8.11 History (monthly archive)

**Routes:**

- `/history` — list of past months
- `/history/[month]` — frozen read-only snapshot for a given month (`YYYY-MM`)

**`/history` layout:**

- **Year switcher** in the header.
- **List of month cards** (most recent first), one per month with data. Each card shows:
  - Month name (e.g., "October 2025")
  - Income / Expenses / Total savings (explicit + underspend, with a small split visualization)
  - Status badge: "On track" (under budget), "Over budget" (red), "No plan" (gray) if no `monthly_plan` existed.
  - Tap → `/history/[month]`.
- Source: `get_month_summary_range(yearStart, yearEnd)`.

**`/history/[month]` layout** — same visual structure as `/dashboard`, but:

- All data is locked to the selected month.
- All actions removed (no quick-add, no edit). Read-only.
- "View transactions for this month" → `/transactions?month=YYYY-MM`.
- "View budgets for this month" → `/budgets?month=YYYY-MM`.

This is the canonical "I want to compare what I did in March to what I did in October" surface.

---

## 9. Shared Design System

### 9.1 Color & theme

- Tailwind theme extended with `--background`, `--foreground`, `--primary`, `--muted`, `--accent`, `--destructive`, etc. (shadcn defaults).
- Dark mode: `class` strategy, controlled by `next-themes`.
- Brand: a single accent (default `indigo-500` / `#6366f1`), low-saturation neutrals everywhere else.
- Money colors: income = `emerald-600`, expense = `rose-600`, saving = `sky-600`, debt = `amber-600`. Defined once in `lib/constants.ts`.

### 9.2 Typography

- Sans: **Inter Variable** (via `next/font/google`).
- Numeric: same Inter with `font-feature-settings: 'tnum'` (tabular nums) for all money displays.
- Scale: shadcn defaults.

### 9.3 Layout

- **Desktop**: left sidebar (240px) with nav + user menu; main content with max-width 1200px. Sidebar order: Dashboard, Transactions, Budgets, Categories, Analytics, History, Savings, Debts, Accounts, Settings.
- **Mobile**: bottom tab bar (5 tabs: Dashboard, Transactions, Budgets, Analytics, More); "More" opens a sheet linking to Categories, History, Savings, Debts, Accounts, Settings. FAB sits above the tab bar for quick-add.
- Breakpoint: `md: 768px`.

### 9.4 Motion

- Framer Motion only for: sheet entry, FAB micro-interaction, list item enter/exit.
- No "wow" animations on data — fintech credibility > flash.

### 9.5 Accessibility

- All interactive elements keyboard-reachable.
- Focus rings preserved (shadcn defaults).
- Form errors announced (`aria-live`).
- Color is never the sole signal — icons + text accompany budget color states.
- Min touch target 44×44 on mobile.

---

## 10. PWA & Offline Strategy

### 10.1 PWA basics

- `app/manifest.ts` with name, short_name, start_url `/dashboard`, display `standalone`, icons (192/512/maskable), theme_color, background_color, shortcuts (Quick Add).
- `@ducanh2912/next-pwa` configured in `next.config.mjs`:
  - `dest: "public"`, `cacheOnFrontEndNav: true`, `aggressiveFrontEndNavCaching: true`.
  - Runtime caching rules: `NetworkFirst` for `/_next/data`, `StaleWhileRevalidate` for static assets, `NetworkOnly` for `POST` (we handle offline ourselves).
- Install prompt: capture `beforeinstallprompt`, surface a button in `/settings`.

### 10.2 Offline reads

- Shell (sidebar, topbar, route HTML for visited pages) cached by SW.
- Last fetched data per route stored in IndexedDB under key `cache:<route>:<query>` with a short TTL (1h). On offline, hydrate from cache and show a banner: "Offline — showing last synced data."

### 10.3 Offline writes (the important part)

```
User submits TransactionForm
  ├── generate client_id = crypto.randomUUID()
  ├── optimistic update (TanStack Query setQueryData)
  ├── call Server Action
  │     ├── online + success → done (server returns the row, replace optimistic)
  │     └── network failure   → catch in client → push to outbox
  └── if offline detected up-front → push to outbox directly (skip server call)

Outbox (IndexedDB, object store `outbox`)
  { id, op: 'create'|'update'|'delete', table, payload, attempts, createdAt }

Flush trigger:
  - on `online` event
  - on app focus
  - every 30s while app open and online
Flush logic:
  - drain in FIFO
  - server action is idempotent via (user_id, client_id) unique index
  - on success → remove from outbox + reconcile query cache
  - on failure → exponential backoff (cap 5 retries) then surface in a "Sync issues" panel in Settings
```

Idempotency: server action signature accepts `client_id`; on `create`, it does `insert ... on conflict (user_id, client_id) do update set ...`.

### 10.4 What does NOT go offline (MVP)

- Auth (sign-in/up requires network — show explicit message).
- Analytics RPCs (read-only; show cached + banner).
- Category/account creation (rare; require online — keeps offline write surface narrow and safe).

---

## 11. Server Actions vs Client Queries — Conventions

| Action                                                   | Where it runs                  | Pattern                                                                            |
| -------------------------------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------- |
| Initial page load (read)                                 | RSC                            | `supabase.from(...).select()` in `page.tsx`                                        |
| Mutations                                                | Server Action (`'use server'`) | Validate with Zod → mutate → `revalidatePath`                                      |
| Optimistic UI / paginated list                           | Client + TanStack Query        | `useQuery` / `useInfiniteQuery`; mutations call the server action and update cache |
| Live numeric tickers (chart hover, form computed totals) | Client component               | Local React state                                                                  |

Server action template:

```ts
"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { transactionSchema } from "@/modules/transactions";

export async function createTransaction(input: unknown) {
  const data = transactionSchema.parse(input);
  const sb = await createServerClient();
  const { data: row, error } = await sb
    .from("transactions")
    .upsert({ ...data }, { onConflict: "user_id,client_id" })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  return row;
}
```

---

## 12. Forms & Validation

- One Zod schema per entity in `modules/<feature>/schemas/`.
- Schemas are imported by **both** the form (`react-hook-form` + `zodResolver`) and the server action — same source of truth.
- Server actions always re-validate (never trust the client).
- Money input: custom component takes string → emits cents (bigint serialised as string in transit).

---

## 13. Error / Loading / Empty States

Every route page provides three states. Use these primitives:

- `loading.tsx` next to each route → skeleton matching the layout.
- `error.tsx` next to each route → friendly message + retry button.
- `<EmptyState />` shared component → icon + headline + CTA. Used inside route bodies when data is empty.

Define them up-front; do not let Claude Code ship a route without all three.

---

## 14. Onboarding Flow (detailed UX)

```
/login ──→ first time? ──yes──→ /onboarding ──→ /dashboard
                       └─no──→ /dashboard
```

Onboarding writes (one server action `completeOnboarding`):

- `update profiles set full_name, currency, locale, timezone, onboarded_at`
- `insert into categories` (the selected starter set, scoped to user)
- `insert into accounts` (the first account)

If any step fails, the wizard stays on that step with the error inline; no partial commit (wrap in a Postgres function for atomicity if needed).

---

## 15. Seed Data (development)

`supabase/seed.sql` populates one demo user (`demo@budget.local`, password `Demo1234!`) with:

- Profile (USD, en-US, UTC).
- 3 accounts: Cash, Main Bank, Credit Card.
- 8 categories across all 4 types.
- **3 months of transactions** (current + previous two) with realistic weighting so charts and `/history` have something to render.
- **3 `monthly_plans`** — one per seeded month (e.g., expected income $5,000), with **budgets** per category for each month.
- 2 savings goals (one in progress, one near complete).
- 2 debts (one each side) with 1 payment on each.

A `pnpm db:seed` script runs migrations + seed against the local Supabase.

---

## 16. Environment Setup

`.env.local.example`:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=                # server only, never imported in client code
NEXT_PUBLIC_APP_NAME="Budget"
```

**Local dev**

```bash
pnpm i
pnpm supabase start            # local Supabase via Docker
pnpm db:push                   # apply migrations
pnpm db:seed                   # seed demo data
pnpm gen:types                 # supabase gen types typescript --local > lib/supabase/types.ts
pnpm dev
```

`package.json` scripts to include: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `e2e`, `db:push`, `db:seed`, `db:reset`, `gen:types`.

---

## 17. Build Order for Claude Code (phased — each phase deployable)

> Build phase-by-phase. Do not move to the next phase until the current one passes its acceptance check.

### Phase 0 — Bootstrap

- `create-next-app` with TS, Tailwind, ESLint, App Router, `src/` **off** (use root `app/`).
- Install: shadcn (init), lucide-react, zod, react-hook-form, @hookform/resolvers, @supabase/supabase-js, @supabase/ssr, @tanstack/react-query, date-fns, date-fns-tz, recharts, next-themes, @ducanh2912/next-pwa, idb, zustand.
- Configure Tailwind, dark mode `class`, fonts, shadcn theme.
- Add ESLint `no-restricted-imports` rule for module boundaries.
- Add husky + lint-staged.

**Done when:** `pnpm dev` shows a blank themed page; `pnpm typecheck` and `pnpm lint` pass.

### Phase 1 — Supabase + schema

- Init local Supabase, write migrations (§6), apply.
- Generate types into `lib/supabase/types.ts`.
- Implement `lib/supabase/{client,server,middleware}.ts`.
- Add `middleware.ts` with session refresh + route guards.

**Done when:** types compile against a query; protected route redirects unauthed users.

### Phase 2 — Auth + onboarding

- Build `/login`, `/signup`, `/onboarding`.
- Server actions: `signIn`, `signUp`, `signOut`, `completeOnboarding`.

**Done when:** new user can sign up → onboard → land on `/dashboard`.

### Phase 3 — Shell + design system

- `(app)/layout.tsx`: sidebar (desktop) + bottom tab bar (mobile) + topbar.
- Theme toggle, `<EmptyState>`, `<ErrorState>`, skeletons, `OfflineBanner`, `CommandMenu`.
- `MoneyInput`, `DatePicker`, `CategorySelect`, `AccountSelect` shared form components.

**Done when:** navigating between empty routes works, theme persists, mobile/desktop layouts respond.

### Phase 4 — Categories + Accounts

- Full CRUD with archive-not-delete on referenced rows.
- **Category detail page** `/categories/[id]` with 12-month trend chart, recent transactions, stats, current-month projection.

**Done when:** demo user can manage both, and tapping any category opens its detail page with real data.

### Phase 5 — Transactions

- List, filters, infinite scroll, form, swipe actions, undo toast.
- Server actions wired; `client_id` populated; revalidation works.

**Done when:** can add/edit/delete a transaction and see it reflect on dashboard.

### Phase 6 — Budgets + Monthly Plan

- Month switcher, inline-edit, progress bars, threshold colors, projection overlay on each bar.
- **`monthly_plans` migration + `save_monthly_plan` RPC.**
- **`/budgets/setup` wizard** — 3-step flow (income → allocate → review), live unallocated total, "copy last month" and "auto-balance" helpers.
- Plan card on `/budgets` showing expected vs allocated vs unallocated.

**Done when:** can run setup for a fresh month, see the plan card populated, and edit allocations directly on `/budgets`.

### Phase 7 — Dashboard + Analytics + History

- Implement all analytics RPCs in DB (including `get_category_history`, `get_month_summary_range`).
- Build dashboard: plan card, KPI row, **two-savings card**, projection strip, budget rail, recent transactions.
- Build `/analytics` charts (Recharts) + insights panel — including savings composition stacked bar.
- **Build `/history` and `/history/[month]`** — months archive + frozen snapshot view.

**Done when:** dashboard shows live numbers, analytics charts render, and `/history` lists past months with clickable snapshots.

### Phase 8 — Savings + Debts

- Goal cards, debt payments, computed remaining.

### Phase 9 — Offline / PWA

- Wire `@ducanh2912/next-pwa`, manifest, icons.
- IndexedDB outbox + flush logic.
- "Offline" banner, "Sync issues" panel in settings.

**Done when:** Chrome DevTools "Offline" mode allows browsing visited pages and queuing a new transaction that syncs on reconnect.

### Phase 10 — Polish

- Loading skeletons everywhere, empty states everywhere, error boundaries everywhere.
- CSV export, delete account flow, install button.
- One Playwright smoke test: signup → onboard → add transaction → see on dashboard.

---

## 18. Acceptance Criteria (Definition of Done)

The app is shippable when **all** of these are true:

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test` all green.
- [ ] Playwright smoke test passes.
- [ ] Lighthouse PWA score ≥ 90 on mobile; Performance ≥ 85; Accessibility ≥ 95.
- [ ] All routes have loading, error, and empty states.
- [ ] No `any` types in module code (`lib/supabase/types.ts` types flow through).
- [ ] All tables have RLS enabled and a policy; verified by a script that lists tables missing policies.
- [ ] No client-side imports of `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] Money never appears as a float anywhere (`bigint`/string only).
- [ ] Offline: page reloads while offline still render visited routes; new transaction queues and syncs on reconnect.
- [ ] Dark mode parity — every screen checked in both themes.
- [ ] Keyboard: every action reachable without a mouse.
- [ ] Mobile: bottom tab bar + FAB usable one-handed; 44px min targets.
- [ ] Demo seed loads without errors and produces a believable dashboard.
- [ ] Two savings figures (explicit + underspend) are visible together on the dashboard, never as a single anonymous number.
- [ ] Budget setup wizard at `/budgets/setup` can be completed end-to-end and produces both a `monthly_plans` row and the matching `budgets` rows in a single transaction.
- [ ] Per-category projection appears on `/budgets` and on `/categories/[id]`.
- [ ] `/history` lists every month with seeded data; clicking a month renders a read-only snapshot.

---

## 19. Out of Scope for v1 (intentional)

- Multi-currency per transaction (single currency per user only).
- Recurring transactions (schema-ready via a `recurring_templates` table to be added in v1.1; UI deferred).
- Receipt OCR / bank sync (Plaid etc.).
- Multi-user / shared budgets.
- Push notifications.
- Native mobile app.

---

## 20. Quick Reference — File-to-Feature Map

| Feature             | Route file                           | Module                                                         | DB tables                                  |
| ------------------- | ------------------------------------ | -------------------------------------------------------------- | ------------------------------------------ |
| Auth                | `app/(auth)/**`                      | `modules/auth`                                                 | `auth.users`, `profiles`                   |
| Onboarding          | `app/onboarding/page.tsx`            | `modules/profile`, `modules/categories`, `modules/accounts`    | `profiles`, `categories`, `accounts`       |
| Dashboard           | `app/(app)/dashboard/page.tsx`       | `modules/analytics`, `modules/transactions`, `modules/budgets` | (reads many)                               |
| Transactions        | `app/(app)/transactions/**`          | `modules/transactions`                                         | `transactions`                             |
| Categories (grid)   | `app/(app)/categories/page.tsx`      | `modules/categories`                                           | `categories`                               |
| Category detail     | `app/(app)/categories/[id]/page.tsx` | `modules/categories`, `modules/analytics`                      | `categories`, `transactions`, `budgets`    |
| Budgets             | `app/(app)/budgets/page.tsx`         | `modules/budgets`                                              | `budgets`, `monthly_plans`, `transactions` |
| Budget setup wizard | `app/(app)/budgets/setup/page.tsx`   | `modules/budgets`                                              | `monthly_plans`, `budgets`                 |
| Analytics           | `app/(app)/analytics/page.tsx`       | `modules/analytics`                                            | (RPCs)                                     |
| History (archive)   | `app/(app)/history/page.tsx`         | `modules/analytics`                                            | (RPCs)                                     |
| History (snapshot)  | `app/(app)/history/[month]/page.tsx` | `modules/analytics`                                            | (RPCs)                                     |
| Savings             | `app/(app)/savings/page.tsx`         | `modules/savings`                                              | `savings_goals`, `transactions`            |
| Debts               | `app/(app)/debts/page.tsx`           | `modules/debts`                                                | `debts`, `debt_payments`                   |
| Accounts            | `app/(app)/accounts/page.tsx`        | `modules/accounts`                                             | `accounts`, `transactions`                 |
| Settings            | `app/(app)/settings/page.tsx`        | `modules/profile`                                              | `profiles`                                 |

---

**End of architecture spec.** Hand this entire document to Claude Code as the first message of the build session, followed by: _"Start Phase 0. Do not move to the next phase until the acceptance check passes."_
