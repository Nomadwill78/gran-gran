-- Gran Gran database schema.
-- Safe to run on a brand new project OR on top of an earlier version:
-- every statement is idempotent. Run the whole file in the Supabase SQL editor.

-- One row per person per day. Holds the conversation and whether the day was paid.
create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  messages jsonb not null default '[]'::jsonb,
  closed boolean not null default false,
  paid boolean not null default false,
  stripe_session_id text unique,
  turns integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, day)
);

-- Columns added in later versions.
alter table public.issues add column if not exists paid boolean not null default false;
alter table public.issues add column if not exists stripe_session_id text unique;
alter table public.issues add column if not exists turns integer not null default 0;

-- One row per person with a Porch Pass or Rocking Chair subscription.
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  plan text,
  status text not null,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_customer_idx
  on public.subscriptions (stripe_customer_id);

-- A ledger of every successful payment, for your own bookkeeping and refunds.
create table if not exists public.payments (
  stripe_session_id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  plan text,
  amount_cents integer,
  currency text,
  day date,
  duplicate boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.issues enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

-- People can read their own rows. All writes go through the server with the
-- service role key, so there are deliberately no insert/update policies.
-- The payments table has no policies at all: only the server can see it.
drop policy if exists "Users read own issues" on public.issues;
create policy "Users read own issues"
  on public.issues for select
  using (auth.uid() = user_id);

drop policy if exists "Users read own subscription" on public.subscriptions;
create policy "Users read own subscription"
  on public.subscriptions for select
  using (auth.uid() = user_id);
