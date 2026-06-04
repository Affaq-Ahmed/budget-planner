-- Fix: createTransaction upserts with ON CONFLICT (user_id, client_id), but the
-- original arbiter index was PARTIAL (`where client_id is not null`). Postgres
-- can only use a partial index as an ON CONFLICT arbiter if the statement
-- repeats the same predicate, which supabase-js's `.upsert({ onConflict })`
-- does not do. The result on a live DB is:
--   "there is no unique or exclusion constraint matching the ON CONFLICT
--    specification"
-- which broke both online creates and the offline outbox sync.
--
-- Replacing it with a NON-partial unique index makes it a valid arbiter. A
-- plain unique index still permits multiple rows with a NULL client_id (NULLs
-- are distinct in a unique index), so server-side inserts without a client_id
-- keep working exactly as before. No duplicate (user_id, client_id) pairs can
-- exist (the old partial index already enforced that), so the rebuild is safe.

drop index if exists public.transactions_user_client_id_uidx;

create unique index transactions_user_client_id_uidx
  on public.transactions (user_id, client_id);
