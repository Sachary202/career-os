-- Run this in your Supabase SQL Editor (supabase.com → your project → SQL Editor)

create table if not exists career_data (
  id         bigint generated always as identity primary key,
  user_id    text not null,
  slug       text not null,
  payload    jsonb not null,
  updated_at timestamptz default now(),
  unique(user_id, slug)
);

-- Allow all reads and writes (single-user private app — no auth needed)
alter table career_data enable row level security;

create policy "allow all" on career_data
  for all using (true) with check (true);
