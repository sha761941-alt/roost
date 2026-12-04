-- AHMEDxALGO marketplace listings (review-first; payments/download delivery are separate integrations).
create table if not exists public.marketplace_products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 20 and 5000),
  product_type text not null check (product_type in ('indicator','mt5_ea','course','tool','other')),
  price numeric(12,2) not null default 0 check (price >= 0),
  currency text not null default 'USD' check (currency in ('USD','PKR')),
  preview_url text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','archived')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists marketplace_products_status_created_idx on public.marketplace_products(status, created_at desc);
create index if not exists marketplace_products_seller_idx on public.marketplace_products(seller_id, created_at desc);
alter table public.marketplace_products enable row level security;
drop policy if exists "Public can view approved marketplace products" on public.marketplace_products;
create policy "Public can view approved marketplace products" on public.marketplace_products
  for select to authenticated using (status = 'approved');
drop policy if exists "Sellers can view their own marketplace products" on public.marketplace_products;
create policy "Sellers can view their own marketplace products" on public.marketplace_products
  for select to authenticated using (seller_id = auth.uid());
drop policy if exists "Admins can view all marketplace products" on public.marketplace_products;
create policy "Admins can view all marketplace products" on public.marketplace_products
  for select to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','superadmin')));
drop policy if exists "Users can submit marketplace products" on public.marketplace_products;
create policy "Users can submit marketplace products" on public.marketplace_products
  for insert to authenticated with check (seller_id = auth.uid() and status = 'pending');
drop policy if exists "Sellers can edit pending marketplace products" on public.marketplace_products;
create policy "Sellers can edit pending marketplace products" on public.marketplace_products
  for update to authenticated using (seller_id = auth.uid() and status in ('pending','rejected'))
  with check (seller_id = auth.uid() and status in ('pending','rejected'));
drop policy if exists "Admins can moderate marketplace products" on public.marketplace_products;
create policy "Admins can moderate marketplace products" on public.marketplace_products
  for update to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','superadmin')))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','superadmin')));
