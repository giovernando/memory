-- Apply this migration to an existing Supabase project to enable online orders.
create table if not exists public.orders (
  id uuid default gen_random_uuid() primary key,
  order_code text not null,
  customer_name text not null,
  customer_phone text not null,
  payment_method text not null check (payment_method in ('bank_transfer', 'qris', 'cash')),
  fulfillment_type text not null check (fulfillment_type in ('pickup', 'delivery')),
  delivery_address text,
  notes text,
  order_items jsonb not null,
  subtotal numeric not null check (subtotal >= 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.orders add column if not exists order_code text;
alter table public.orders add column if not exists payment_method text;
update public.orders
set order_code = 'LEGACY-' || upper(left(replace(id::text, '-', ''), 12))
where order_code is null or btrim(order_code) = '';
alter table public.orders alter column order_code set not null;
create unique index if not exists orders_order_code_unique on public.orders (order_code);
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method is null or payment_method in ('bank_transfer', 'qris', 'cash')) not valid;

alter table public.orders enable row level security;

drop policy if exists "Allow Public Insert Orders" on public.orders;
create policy "Allow Public Insert Orders" on public.orders
  for insert with check (status = 'pending');
drop policy if exists "Allow Authenticated Read Orders" on public.orders;
create policy "Allow Authenticated Read Orders" on public.orders
  for select to authenticated using (true);
drop policy if exists "Allow Authenticated Update Order Status" on public.orders;
create policy "Allow Authenticated Update Order Status" on public.orders
  for update to authenticated
  using (true)
  with check (status in ('pending', 'confirmed', 'completed', 'cancelled'));

grant insert on table public.orders to anon, authenticated;
grant select on table public.orders to authenticated;
grant update (status) on table public.orders to authenticated;

notify pgrst, 'reload schema';
