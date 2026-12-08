-- Run once in the Supabase SQL editor for the live store.
-- The website talks to these tables from the server with the service-role key;
-- row level security is on with no public policies, so browsers can't read them directly.

create table if not exists products (
  code text primary key,
  data jsonb not null,          -- product details from the Excel (see lib/types.ts Product)
  excel_stock integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists settings (
  id integer primary key check (id = 1),
  data jsonb not null           -- discounts, delivery fees, category settings, hidden products
);

create table if not exists orders (
  id uuid primary key,
  number text unique not null,
  created_at timestamptz not null default now(),
  status text not null,
  customer_email text not null,
  data jsonb not null
);
create index if not exists orders_customer_email on orders (customer_email);
create index if not exists orders_status on orders (status);

create table if not exists enquiries (
  id uuid primary key,
  created_at timestamptz not null default now(),
  status text not null,          -- new, contacted, closed
  data jsonb not null            -- see lib/types.ts Enquiry
);
create index if not exists enquiries_status on enquiries (status);

-- Signed-in customers: saved product lists and trade account details (added 2026-12-08).
create table if not exists accounts (
  email text primary key,
  trade_status text,             -- null, pending, approved, rejected
  updated_at timestamptz not null default now(),
  data jsonb not null            -- see lib/types.ts Account
);
create index if not exists accounts_trade_status on accounts (trade_status);

alter table products enable row level security;
alter table settings enable row level security;
alter table orders enable row level security;
alter table enquiries enable row level security;
alter table accounts enable row level security;

-- Newer Supabase projects don't give the server's secret key access to new tables
-- automatically, so grant it here. Browsers (anon, authenticated) get nothing.
grant usage on schema public to service_role;
grant select, insert, update, delete on products, settings, orders, enquiries, accounts to service_role;
