-- AHMEDxALGO centralized commission engine.
-- Rules can be global, category, seller, or product scoped. More specific rules win.
create table if not exists public.commission_rules (
  id uuid primary key default gen_random_uuid(),
  scope_type text not null check (scope_type in ('global','category','seller','product')),
  scope_id text,
  commission_percent numeric(7,4) not null default 0 check (commission_percent between 0 and 100),
  fixed_fee numeric(12,2) not null default 0 check (fixed_fee >= 0),
  currency text not null default 'USD' check (currency in ('USD','PKR')),
  is_active boolean not null default true,
  description text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((scope_type = 'global' and scope_id is null) or (scope_type <> 'global' and scope_id is not null and length(trim(scope_id)) > 0))
);
create unique index if not exists commission_rules_scope_unique
  on public.commission_rules(scope_type, coalesce(scope_id, ''));
create index if not exists commission_rules_active_scope_idx on public.commission_rules(is_active, scope_type);

create table if not exists public.commission_transactions (
  id uuid primary key default gen_random_uuid(),
  external_reference text not null unique,
  source text not null,
  seller_id uuid references public.profiles(id) on delete set null,
  buyer_id uuid references public.profiles(id) on delete set null,
  product_id uuid references public.marketplace_products(id) on delete set null,
  gross_amount numeric(12,2) not null check (gross_amount >= 0),
  commission_percent numeric(7,4) not null check (commission_percent between 0 and 100),
  fixed_fee numeric(12,2) not null default 0 check (fixed_fee >= 0),
  commission_amount numeric(12,2) not null check (commission_amount >= 0),
  seller_net_amount numeric(12,2) not null check (seller_net_amount >= 0),
  currency text not null check (currency in ('USD','PKR')),
  rule_id uuid references public.commission_rules(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','paid','refunded','reversed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists commission_transactions_seller_idx on public.commission_transactions(seller_id, created_at desc);
create index if not exists commission_transactions_status_idx on public.commission_transactions(status, created_at desc);

alter table public.commission_rules enable row level security;
alter table public.commission_transactions enable row level security;

drop policy if exists "Admins manage commission rules" on public.commission_rules;
create policy "Admins manage commission rules" on public.commission_rules
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','superadmin')))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','superadmin')));

drop policy if exists "Admins view commission transactions" on public.commission_transactions;
create policy "Admins view commission transactions" on public.commission_transactions
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','superadmin')));
drop policy if exists "Sellers view own commission transactions" on public.commission_transactions;
create policy "Sellers view own commission transactions" on public.commission_transactions
  for select to authenticated using (seller_id = auth.uid());

-- Only the trusted backend/service role can write transaction ledger entries.
revoke insert, update, delete on public.commission_transactions from anon, authenticated;
grant select on public.commission_transactions to authenticated;
grant all on public.commission_transactions to service_role;
grant select, insert, update, delete on public.commission_rules to authenticated;
