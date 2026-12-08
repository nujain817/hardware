-- Run once in Supabase → SQL Editor to switch on saved lists and trade accounts (2026-12-08).
-- Safe to run again: it changes nothing that already exists.
create table if not exists accounts (
  email text primary key,
  trade_status text,             -- null, pending, approved, rejected
  updated_at timestamptz not null default now(),
  data jsonb not null            -- see lib/types.ts Account
);
create index if not exists accounts_trade_status on accounts (trade_status);
alter table accounts enable row level security;
grant select, insert, update, delete on accounts to service_role;
