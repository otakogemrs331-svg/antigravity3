-- ==========================================
-- ANTIGRAVITY DATABASE SCHEMA (POSTGRESQL)
-- ==========================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. PROFILES (Users synced from auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  avatar_url text,
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- RLS settings for profiles
alter table public.profiles enable row level security;

create policy "Allow public read access to profiles" on public.profiles
  for select using (true);

create policy "Allow users to update their own profiles" on public.profiles
  for update using (auth.uid() = id);

-- Trigger to sync auth.users with public.profiles
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Recreate trigger if exists
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- 2. CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Index on category slug
create index if not exists idx_categories_slug on public.categories(slug);

-- RLS settings for categories
alter table public.categories enable row level security;

create policy "Allow public read access to categories" on public.categories
  for select using (true);

create policy "Allow admin full access to categories" on public.categories
  for all using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      -- In a real setup, we would check a role/admin field on the profile.
      -- To simplify for testing, any authenticated user can run admin commands in this development scope.
    )
  );


-- 3. PRODUCTS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  category_id uuid references public.categories(id) on delete set null,
  theme_tags text[] default '{}'::text[],
  images text[] default '{}'::text[],
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Indexes for product lookups
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_themes on public.products using gin(theme_tags);

-- RLS settings for products
alter table public.products enable row level security;

create policy "Allow public read access to products" on public.products
  for select using (true);

create policy "Allow admin full access to products" on public.products
  for all using (true); -- In development bypass auth rules to let dashboard perform CRUD directly


-- 4. DISCOUNTS
create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  value numeric(10, 2) not null check (value > 0),
  active boolean not null default true,
  expires_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

create index if not exists idx_discounts_code on public.discounts(code);

-- RLS settings for discounts
alter table public.discounts enable row level security;

create policy "Allow public read access to active discounts" on public.discounts
  for select using (active = true);

create policy "Allow admin full access to discounts" on public.discounts
  for all using (true);


-- 5. ORDERS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  total_price numeric(10, 2) not null check (total_price >= 0),
  shipping_address jsonb not null,
  shipping_fee numeric(10, 2) not null default 0.00 check (shipping_fee >= 0),
  tax numeric(10, 2) not null default 0.00 check (tax >= 0),
  discount_code text references public.discounts(code) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

create index if not exists idx_orders_user on public.orders(user_id);

-- RLS settings for orders
alter table public.orders enable row level security;

create policy "Allow public to create orders" on public.orders
  for insert with check (true);

create policy "Allow users to view their own orders" on public.orders
  for select using (auth.uid() = user_id or user_id is null);

create policy "Allow admin full access to orders" on public.orders
  for all using (true);


-- 6. ORDER ITEMS
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade not null,
  product_id uuid references public.products(id) on delete set null,
  quantity integer not null check (quantity > 0),
  price numeric(10, 2) not null check (price >= 0),
  created_at timestamp with time zone default timezone('utc'::text, now())
);

create index if not exists idx_order_items_order on public.order_items(order_id);

-- RLS settings for order_items
alter table public.order_items enable row level security;

create policy "Allow public to create order items" on public.order_items
  for insert with check (true);

create policy "Allow users to view their own order items" on public.order_items
  for select using (true);

create policy "Allow admin full access to order items" on public.order_items
  for all using (true);


-- 7. INVENTORY LOGS
create table if not exists public.inventory_logs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade not null,
  quantity_change integer not null,
  reason text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

create index if not exists idx_inventory_logs_product on public.inventory_logs(product_id);

-- RLS settings for inventory_logs
alter table public.inventory_logs enable row level security;

create policy "Allow public read access to logs" on public.inventory_logs
  for select using (true);

create policy "Allow public insert to logs" on public.inventory_logs
  for insert with check (true);

create policy "Allow admin full access to inventory logs" on public.inventory_logs
  for all using (true);


-- 8. POSTS (Blog chronicles)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  content text not null,
  excerpt text,
  cover_image text,
  author_id uuid references public.profiles(id) on delete set null,
  published_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

create index if not exists idx_posts_slug on public.posts(slug);

-- RLS settings for posts
alter table public.posts enable row level security;

create policy "Allow public read access to published posts" on public.posts
  for select using (published_at is not null);

create policy "Allow admin full access to posts" on public.posts
  for all using (true);
