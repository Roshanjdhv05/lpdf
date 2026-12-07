-- LivePDF Database Schema
-- Run this in your Supabase SQL editor

-- Enable nanoid extension (or use gen_random_uuid for simplicity)
-- If nanoid extension not available, we use a custom function
create or replace function nanoid(size int default 7)
returns text
language plpgsql
as $$
declare
  alphabet text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  id text := '';
  i int := 0;
  byte_arr bytea;
  alphabet_len int := length(alphabet);
begin
  byte_arr := gen_random_bytes(size);
  while i < size loop
    id := id || substr(alphabet, (get_byte(byte_arr, i) % alphabet_len) + 1, 1);
    i := i + 1;
  end loop;
  return id;
end;
$$;

-- ─── Documents ─────────────────────────────────────────────────────────────
create table if not exists documents (
  id          text primary key default nanoid(7),
  user_id     uuid references auth.users on delete cascade not null,
  title       text not null default 'Untitled',
  content     text not null default '',
  author      text,
  category    text default 'Other',
  description text,
  published   boolean default true,
  version     int default 1,
  views       int default 0,
  downloads   int default 0,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

alter table documents enable row level security;

create policy "owner full access"
  on documents for all
  using (auth.uid() = user_id);

create policy "public can read published"
  on documents for select
  using (published = true);

-- ─── Version History ────────────────────────────────────────────────────────
create table if not exists document_versions (
  id        bigserial primary key,
  doc_id    text references documents(id) on delete cascade not null,
  version   int not null,
  content   text not null,
  saved_at  timestamptz default now()
);

alter table document_versions enable row level security;

create policy "owner can read versions"
  on document_versions for select
  using (
    auth.uid() = (select user_id from documents where id = doc_id)
  );

create policy "owner can insert versions"
  on document_versions for insert
  with check (
    auth.uid() = (select user_id from documents where id = doc_id)
  );

-- ─── Analytics Events ───────────────────────────────────────────────────────
create table if not exists doc_events (
  id         bigserial primary key,
  doc_id     text references documents(id) on delete cascade not null,
  event      text not null check (event in ('open', 'download', 'update', 'view')),
  version    int,
  referrer   text,
  created_at timestamptz default now()
);

alter table doc_events enable row level security;

create policy "owner can read events"
  on doc_events for select
  using (
    auth.uid() = (select user_id from documents where id = doc_id)
  );

create policy "anyone can insert events"
  on doc_events for insert
  with check (true);

-- ─── Auto-update updated_at ─────────────────────────────────────────────────
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger documents_updated_at
  before update on documents
  for each row execute function update_updated_at();

-- ─── Profiles (auto-created on signup) ─────────────────────────────────────
create table if not exists profiles (
  id           uuid references auth.users on delete cascade primary key,
  display_name text,
  avatar_url   text,
  plan         text default 'free',
  created_at   timestamptz default now()
);

alter table profiles enable row level security;

create policy "users can read own profile"
  on profiles for select
  using (auth.uid() = id);

create policy "users can update own profile"
  on profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'User'
    ),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
